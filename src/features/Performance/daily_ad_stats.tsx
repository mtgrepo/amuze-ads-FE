import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { format } from "date-fns";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAdminOverviewQuery } from "../../Composable/Query/dailyAdStats/useAdminOverviewQuery";
import { useAdminTrendQuery } from "../../Composable/Query/dailyAdStats/useAdminTrendQuery";
import { useAdvertiserOptionsQuery } from "../../Composable/Query/dailyAdStats/useAdvertiserOptionsQuery";
import { useAdTypeBreakdownQuery } from "../../Composable/Query/dailyAdStats/useAdTypeBreakdownQuery";
import { useAdDetailQuery } from "../../Composable/Query/content/useAdDetailQuery";
import type { AdTypeBreakdownItem, DemographicRow } from "../../dto/response/dailyAdStats/dailyAdStatsResponse";
import type { AdResponse } from "../../dto/response/content/adResponse";
import { useDemographicsQuery } from "../../Composable/Query/dailyAdStats/useDemographicsQuery";
import { useAdListQuery } from "../../Composable/Query/content/useAdListQuery";
import { AudienceCards } from "../../components/Performance/audience_cards";
import { eachDay, parseLocalDate, priorRange, type DateRange } from "../../components/Dashboard/admin/dashboard_utils";
import { adTypeLabel } from "../../components/Content/Ads/ad_formats";
import { AdFilter } from "../../components/Performance/ad_filter";
import { RangeControl, type RangeKey } from "../../components/Performance/range_control";
import { TotalsTrend } from "../../components/Performance/totals_trend";
import { FunnelCard } from "../../components/Performance/funnel_card";
import { AdTypeTable } from "../../components/Performance/ad_type_table";
import { DayTable } from "../../components/Performance/day_table";
import { CRUMB_TRIGGER, groupLabel, rangeForDays, toDayTotals, type DayTotals, type Metric } from "../../components/Performance/performance_types";
import { downloadExcel, excelSheet, type ExcelColumn } from "@/lib/excel";

const ALL = "all";

function periodLabel(range: DateRange): string {
    return `${format(parseLocalDate(range.from), "d MMM")} – ${format(parseLocalDate(range.to), "d MMM")}`;
}

const DAY_COLUMNS: ExcelColumn<DayTotals>[] = [
    { header: "Date", value: (d) => d.date, format: "date" },
    { header: "Impressions", value: (d) => d.impressions, format: "number" },
    { header: "Reach", value: (d) => d.reach, format: "number" },
    { header: "Clicks", value: (d) => d.clicks, format: "number" },
    { header: "CTR", value: (d) => (d.impressions ? d.clicks / d.impressions : null), format: "percent" },
    { header: "Watches", value: (d) => d.watches, format: "number" },
    { header: "Completions", value: (d) => d.completions, format: "number" },
    { header: "VCR", value: (d) => (d.watches ? d.completions / d.watches : null), format: "percent" },
    { header: "Engagements", value: (d) => d.engagements, format: "number" },
];

const AD_TYPE_COLUMNS: ExcelColumn<AdTypeBreakdownItem>[] = [
    { header: "Ad type", value: (p) => adTypeLabel(p.adType) },
    { header: "Impressions", value: (p) => p.impressions, format: "number" },
    { header: "Reach", value: (p) => p.reach, format: "number" },
    { header: "Clicks", value: (p) => p.clicks, format: "number" },
    { header: "CTR", value: (p) => (p.impressions ? p.clicks / p.impressions : null), format: "percent" },
    { header: "Watches", value: (p) => p.watches, format: "number" },
    { header: "VCR", value: (p) => (p.watches ? p.completions / p.watches : null), format: "percent" },
];

const demographicColumns = (label: string): ExcelColumn<DemographicRow>[] => [
    { header: label, value: (r) => groupLabel(r.group) },
    { header: "Impressions", value: (r) => r.impressions, format: "number" },
    { header: "Clicks", value: (r) => r.clicks, format: "number" },
    { header: "CTR", value: (r) => (r.impressions ? r.clicks / r.impressions : null), format: "percent" },
    { header: "Watches", value: (r) => r.watches, format: "number" },
    { header: "VCR", value: (r) => (r.watches ? r.completions / r.watches : null), format: "percent" },
];

/** Who each ad is set to reach, next to what it has delivered so far. */
const TARGETING_COLUMNS: ExcelColumn<AdResponse>[] = [
    { header: "Ad", value: (ad) => ad.adSet.campaign.name },
    { header: "Advertiser", value: (ad) => ad.adSet.campaign.advertiser?.name ?? "" },
    { header: "Status", value: (ad) => ad.status },
    { header: "Ad type", value: (ad) => adTypeLabel(ad.adType) },
    { header: "Targets gender", value: (ad) => groupLabel(ad.adSet.gender) },
    { header: "Targets age from", value: (ad) => ad.adSet.ageMin, format: "number" },
    { header: "Targets age to", value: (ad) => ad.adSet.ageMax, format: "number" },
    { header: "Impressions (all time)", value: (ad) => ad.totalImpressions ?? 0, format: "number" },
    { header: "Clicks (all time)", value: (ad) => ad.totalClicks ?? 0, format: "number" },
];

async function downloadReport(days: DayTotals[], adTypes: AdTypeBreakdownItem[], byAge: DemographicRow[], byGender: DemographicRow[], ads: AdResponse[], range: DateRange) {
    const done = await downloadExcel(`performance-${range.from}-to-${range.to}`, [
        excelSheet("Day by day", DAY_COLUMNS, [...days].reverse()),
        excelSheet("By ad type", AD_TYPE_COLUMNS, adTypes),
        excelSheet("By age", demographicColumns("Age"), byAge),
        excelSheet("By gender", demographicColumns("Gender"), byGender),
        excelSheet("Ads and targeting", TARGETING_COLUMNS, ads),
    ]);
    if (done) toast.success("Report downloaded", { description: `${days.length} ${days.length === 1 ? "day" : "days"}, ${periodLabel(range)}` });
}

export default function DailyAdStats() {
    const [rangeKey, setRangeKey] = useState<RangeKey>("7d");
    const [range, setRange] = useState<DateRange>(() => rangeForDays(7));
    const [metric, setMetric] = useState<Metric>("clicks");
    const [compare, setCompare] = useState(true);
    // First step: a standalone advertiser or an agency. Second step (agency only): one of its clients.
    // An agency with no client chosen means all of that agency's clients combined.
    const [accountId, setAccountId] = useState<string>();
    const [clientId, setClientId] = useState<string>();

    const { advertisers } = useAdvertiserOptionsQuery();
    const accounts = advertisers.filter((a) => a.type === "agency" || !a.agencyId);
    const account = advertisers.find((a) => a.id === accountId);
    const agencyClients = account?.type === "agency" ? advertisers.filter((a) => a.agencyId === account.id) : [];
    const scopeId = clientId ?? accountId;

    // The selected ad lives in the URL (?ad=), so "View performance" links, back and bookmarks all work.
    const [searchParams, setSearchParams] = useSearchParams();
    const adId = searchParams.get("ad") ?? undefined;
    const setAdId = (id: string | undefined) => setSearchParams((params) => {
        if (id) params.set("ad", id); else params.delete("ad");
        return params;
    });
    const { adDetail } = useAdDetailQuery(adId ?? "");
    const adName: string | undefined = adId ? adDetail?.adSet?.campaign?.name : undefined;

    const prior = priorRange(range);
    const { overviewData, isLoading } = useAdminOverviewQuery(range.from, range.to, scopeId, adId);
    const { overviewData: priorOverview } = useAdminOverviewQuery(prior.from, prior.to, scopeId, adId);
    const { trendData } = useAdminTrendQuery(range.from, range.to, scopeId, adId);
    const { trendData: priorTrend } = useAdminTrendQuery(prior.from, prior.to, scopeId, adId);
    const { adTypeData, isLoading: adTypesLoading } = useAdTypeBreakdownQuery(range.from, range.to, scopeId);

    const { byAge, byGender, isLoading: audienceLoading } = useDemographicsQuery(range.from, range.to, scopeId, adId);
    // For the report's targeting sheet: the ads in view (one, if one is picked).
    const { adListData } = useAdListQuery(scopeId);
    const reportAds = ((adListData ?? []) as AdResponse[]).filter((ad) => !adId || ad.id === adId);
    const adSet = adId ? adDetail?.adSet : undefined;

    const current = toDayTotals(eachDay(range), trendData);
    const previous = toDayTotals(eachDay(prior), priorTrend);

    // The ad type endpoint can't narrow to one ad; a single ad has one type, so its totals are that row.
    const adTypes: AdTypeBreakdownItem[] = adId
        ? (overviewData && adDetail?.adType && overviewData.totalImpressions ? [{
            adType: adDetail.adType,
            impressions: overviewData.totalImpressions,
            reach: overviewData.totalReach,
            clicks: overviewData.totalClicks,
            watches: overviewData.totalWatches,
            completions: overviewData.totalCompletions,
            engagements: overviewData.totalEngagements,
        }] : [])
        : adTypeData;

    return (
        <div className="flex w-full min-w-0 flex-col gap-5 px-4 py-6 lg:px-6">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-col gap-2.5">
                    <h1 className="text-[26px] font-semibold tracking-tight">Performance</h1>
                    <div className="flex flex-wrap items-center gap-1.5">
                        <Select
                            value={accountId ?? ALL}
                            onValueChange={(v) => {
                                setAccountId(v === ALL ? undefined : v);
                                setClientId(undefined);
                                setAdId(undefined);
                            }}
                        >
                            <SelectTrigger aria-label="Advertiser" className={CRUMB_TRIGGER}><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value={ALL}>All advertisers</SelectItem>
                                {accounts.map((a) => (
                                    <SelectItem key={a.id} value={a.id}>
                                        {a.name}{a.type === "agency" && <span className="text-muted-foreground"> · agency</span>}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {account?.type === "agency" && (
                            <>
                                <span aria-hidden="true" className="text-muted-foreground">›</span>
                                <Select key={account.id} value={clientId ?? ALL} onValueChange={(v) => { setClientId(v === ALL ? undefined : v); setAdId(undefined); }}>
                                    <SelectTrigger aria-label="Client" className={CRUMB_TRIGGER}><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value={ALL}>All clients</SelectItem>
                                        {agencyClients.map((c) => (
                                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </>
                        )}
                        <span aria-hidden="true" className="text-muted-foreground">›</span>
                        <AdFilter scopeId={scopeId} value={adId} selectedName={adName} onChange={setAdId} />
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                    <RangeControl value={rangeKey} range={range} onChange={(key, r) => { setRangeKey(key); setRange(r); }} />
                    <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-foreground/80">
                        <Checkbox checked={compare} onCheckedChange={(v) => setCompare(!!v)} /> Compare with previous period
                    </label>
                    <Button variant="outline" className="bg-card" onClick={() => void downloadReport(current, adTypes, byAge, byGender, reportAds, range)}>Download report</Button>
                </div>
            </header>

            <TotalsTrend
                current={overviewData}
                previous={priorOverview}
                metric={metric}
                onMetric={setMetric}
                days={current}
                prevDays={previous}
                compare={compare}
                rangeLabel={periodLabel(range)}
                isLoading={isLoading}
            />

            <div className="flex flex-wrap items-stretch gap-4">
                <FunnelCard totals={overviewData} isLoading={isLoading} />
                <AdTypeTable rows={adTypes} isLoading={adId ? isLoading : adTypesLoading} />
            </div>

            <AudienceCards
                byAge={byAge}
                byGender={byGender}
                isLoading={audienceLoading}
                targetAge={adSet ? `${adSet.ageMin}–${adSet.ageMax}` : undefined}
                targetGender={adSet ? groupLabel(adSet.gender) : undefined}
            />

            <DayTable days={current} />
        </div>
    );
}

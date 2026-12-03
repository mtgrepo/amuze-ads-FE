import { useQuery } from "@tanstack/react-query";
import { getAdTypeBreakdown } from "../../../http/apis/dailyAdStats/dailyAdStatsApi";
import type { AdTypeBreakdownItem } from "../../../dto/response/dailyAdStats/dailyAdStatsResponse";

export const useAdTypeBreakdownQuery = (fromDate?: string, toDate?: string, advertiserId?: string) => {
    const { data, isLoading, isError } = useQuery<{ data: AdTypeBreakdownItem[] }>({
        queryKey: ["ad-type-breakdown", fromDate, toDate, advertiserId],
        queryFn: () => getAdTypeBreakdown(fromDate, toDate, advertiserId),
    });
    return { adTypeData: data?.data ?? [], isLoading, isError };
};

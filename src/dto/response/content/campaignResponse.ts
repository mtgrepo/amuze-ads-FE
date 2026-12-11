import type { AdvertisersResponse } from "../advertisers/advertisersResponse"
import type { ObjectiveType } from "../campaignObjective/campaignObjectiveResponse"

/** An objective bought on top of the package, as the ad list returns it. */
export interface CampaignObjectiveCost {
    objectiveType: ObjectiveType,
    targetCount: number,
    cost: number,
}

export interface CampaignResponse {
    id: string,
    name: string,
    modelType: string,
    packageId: string,
    packageName: string,
    /** Days and points per unit, as bought. */
    packageDays: number,
    packagePrice: number,
    packageQuantity: number,
    /** packagePrice × packageQuantity */
    planCost: number,
    objectiveCost: number,
    /** planCost + objectiveCost: the amount paid. */
    totalBudget: number,
    /** Only on the ad list: each objective bought, with its cost. */
    objectives?: CampaignObjectiveCost[],
    spentAmount: number,
    startDate: Date,
    endDate: Date,
    status: string,
    created_at: string,
    updated_at: string,
    advertiser: AdvertisersResponse,
    createdAt: Date,
    advertiserId: string,
}

export interface UtilitiesResult {
    success: boolean;
    statusCode: number;
    message: string;
    data: Record<string, unknown>;
}

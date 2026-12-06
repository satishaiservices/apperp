export interface MobileAppVersionInfo {
    version: string;
    buildNumber: number;
    apkUrl: string;
    forceUpdate: boolean;
    releaseNotes: string;
}
export declare class AppService {
    private cachedVersion;
    getHello(): string;
    getMobileAppVersion(): Promise<MobileAppVersionInfo>;
}

import { Injectable } from '@nestjs/common';

export interface MobileAppVersionInfo {
  version: string;
  buildNumber: number;
  apkUrl: string;
  forceUpdate: boolean;
  releaseNotes: string;
}

const DEFAULT_VERSION_JSON_URL =
  'https://github.com/satishaiservices/apperp/releases/download/android-latest/version.json';
const CACHE_TTL_MS = 5 * 60 * 1000;

@Injectable()
export class AppService {
  private cachedVersion: { data: MobileAppVersionInfo; expiresAt: number } | null = null;

  getHello(): string {
    return 'Hello World!';
  }

  async getMobileAppVersion(): Promise<MobileAppVersionInfo> {
    const envBuild = process.env.APP_LATEST_BUILD
      ? parseInt(process.env.APP_LATEST_BUILD, 10)
      : NaN;
    const envUrl = process.env.APP_APK_URL?.trim();
    const forceUpdate = process.env.APP_FORCE_UPDATE === 'true';

    if (!Number.isNaN(envBuild) && envUrl) {
      return {
        version: process.env.APP_LATEST_VERSION?.trim() || `1.0.${envBuild}`,
        buildNumber: envBuild,
        apkUrl: envUrl,
        forceUpdate,
        releaseNotes: process.env.APP_RELEASE_NOTES?.trim() || '',
      };
    }

    const now = Date.now();
    if (this.cachedVersion && this.cachedVersion.expiresAt > now) {
      return {
        ...this.cachedVersion.data,
        forceUpdate: forceUpdate || this.cachedVersion.data.forceUpdate,
      };
    }

    const metadataUrl = process.env.APP_VERSION_JSON_URL?.trim() || DEFAULT_VERSION_JSON_URL;
    try {
      const res = await fetch(metadataUrl, {
        signal: AbortSignal.timeout(3000),
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const json = (await res.json()) as Partial<MobileAppVersionInfo>;
        const data: MobileAppVersionInfo = {
          version: typeof json.version === 'string' ? json.version : '1.0.0',
          buildNumber: typeof json.buildNumber === 'number' ? json.buildNumber : 1,
          apkUrl: typeof json.apkUrl === 'string' ? json.apkUrl : '',
          forceUpdate: Boolean(json.forceUpdate) || forceUpdate,
          releaseNotes: typeof json.releaseNotes === 'string' ? json.releaseNotes : '',
        };
        this.cachedVersion = { data, expiresAt: now + CACHE_TTL_MS };
        return data;
      }
    } catch {
      // Offline or release not published yet — return safe fallback
    }

    return {
      version: '1.0.0',
      buildNumber: 1,
      apkUrl: '',
      forceUpdate: false,
      releaseNotes: '',
    };
  }
}

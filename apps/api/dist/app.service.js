"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppService = void 0;
const common_1 = require("@nestjs/common");
const DEFAULT_VERSION_JSON_URL = 'https://github.com/satishaiservices/apperp/releases/download/android-latest/version.json';
const CACHE_TTL_MS = 5 * 60 * 1000;
let AppService = class AppService {
    cachedVersion = null;
    getHello() {
        return 'Hello World!';
    }
    async getMobileAppVersion() {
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
                const json = (await res.json());
                const data = {
                    version: typeof json.version === 'string' ? json.version : '1.0.0',
                    buildNumber: typeof json.buildNumber === 'number' ? json.buildNumber : 1,
                    apkUrl: typeof json.apkUrl === 'string' ? json.apkUrl : '',
                    forceUpdate: Boolean(json.forceUpdate) || forceUpdate,
                    releaseNotes: typeof json.releaseNotes === 'string' ? json.releaseNotes : '',
                };
                this.cachedVersion = { data, expiresAt: now + CACHE_TTL_MS };
                return data;
            }
        }
        catch {
        }
        return {
            version: '1.0.0',
            buildNumber: 1,
            apkUrl: '',
            forceUpdate: false,
            releaseNotes: '',
        };
    }
};
exports.AppService = AppService;
exports.AppService = AppService = __decorate([
    (0, common_1.Injectable)()
], AppService);
//# sourceMappingURL=app.service.js.map
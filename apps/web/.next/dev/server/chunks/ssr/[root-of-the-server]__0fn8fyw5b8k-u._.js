module.exports = [
"[externals]/next/dist/compiled/next-server/app-page-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-page-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/action-async-storage.external.js [external] (next/dist/server/app-render/action-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/action-async-storage.external.js", () => require("next/dist/server/app-render/action-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/after-task-async-storage.external.js [external] (next/dist/server/app-render/after-task-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/after-task-async-storage.external.js", () => require("next/dist/server/app-render/after-task-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/dynamic-access-async-storage.external.js [external] (next/dist/server/app-render/dynamic-access-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/dynamic-access-async-storage.external.js", () => require("next/dist/server/app-render/dynamic-access-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-async-storage.external.js [external] (next/dist/server/app-render/work-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/work-async-storage.external.js", () => require("next/dist/server/app-render/work-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-unit-async-storage.external.js [external] (next/dist/server/app-render/work-unit-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/work-unit-async-storage.external.js", () => require("next/dist/server/app-render/work-unit-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/runtime-reacts.external.js [external] (next/dist/server/runtime-reacts.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/runtime-reacts.external.js", () => require("next/dist/server/runtime-reacts.external.js"));

module.exports = mod;
}),
"[project]/src/context/auth-context.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "AuthProvider",
    ()=>AuthProvider,
    "useAuth",
    ()=>useAuth
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$api$2d$client$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/api-client.ts [app-ssr] (ecmascript)");
'use client';
;
;
;
;
const AuthContext = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["createContext"])(undefined);
function AuthProvider({ children }) {
    const [user, setUser] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [tenant, setTenant] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [token, setToken] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [isLoading, setIsLoading] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(true);
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRouter"])();
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["usePathname"])();
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        // Restore session on mount
        try {
            const storedToken = localStorage.getItem('vyhir_token');
            const storedUser = localStorage.getItem('vyhir_user');
            const storedTenant = localStorage.getItem('vyhir_tenant');
            // Refresh tokens are no longer kept in localStorage (httpOnly cookie instead).
            localStorage.removeItem('vyhir_refresh_token');
            if (storedToken && storedUser) {
                setToken(storedToken);
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$api$2d$client$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["setAuthCookie"])();
                setUser(JSON.parse(storedUser));
                if (storedTenant) {
                    setTenant(JSON.parse(storedTenant));
                }
            }
        } catch (e) {
            console.error('Failed to restore auth session', e);
        } finally{
            setIsLoading(false);
        }
    }, []);
    const login = async (identifier, password, requestedMode = 'org')=>{
        const data = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$api$2d$client$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiRequest"])('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                identifier,
                password
            })
        });
        const authUser = applySession(data);
        if (authUser.mustChangePassword) {
            router.push('/change-password');
        } else if (authUser.isPlatformAdmin && requestedMode === 'platform') {
            router.push('/platform');
        } else {
            router.push('/org/dashboard');
        }
    };
    const applySession = (data)=>{
        const authToken = data.accessToken;
        const authUser = {
            id: data.user.id,
            fullName: data.user.fullName,
            email: data.user.email,
            username: data.user.username,
            phone: data.user.phone,
            isPlatformAdmin: !!data.user.isPlatformAdmin,
            mustChangePassword: !!data.user.mustChangePassword
        };
        const authTenant = data.tenant ? {
            id: data.tenant.id,
            name: data.tenant.name,
            slug: data.tenant.slug
        } : null;
        localStorage.setItem('vyhir_token', authToken);
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$api$2d$client$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["setAuthCookie"])();
        localStorage.setItem('vyhir_user', JSON.stringify(authUser));
        if (authTenant) {
            localStorage.setItem('vyhir_tenant', JSON.stringify(authTenant));
        }
        setToken(authToken);
        setUser(authUser);
        setTenant(authTenant);
        return authUser;
    };
    // Accounts with an admin-set or default password must change it before anything else.
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if (!isLoading && user?.mustChangePassword && pathname !== '/change-password') {
            router.replace('/change-password');
        }
    }, [
        isLoading,
        user,
        pathname,
        router
    ]);
    const logout = ()=>{
        // Clears the httpOnly refresh cookie server-side; ignore network errors.
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$api$2d$client$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiRequest"])('/auth/logout', {
            method: 'POST'
        }).catch(()=>{});
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$api$2d$client$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["clearStoredSession"])();
        setToken(null);
        setUser(null);
        setTenant(null);
        router.push('/login');
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(AuthContext.Provider, {
        value: {
            user,
            tenant,
            token,
            isPlatformAdmin: !!user?.isPlatformAdmin,
            isLoading,
            login,
            logout,
            applySession
        },
        children: children
    }, void 0, false, {
        fileName: "[project]/src/context/auth-context.tsx",
        lineNumber: 136,
        columnNumber: 5
    }, this);
}
function useAuth() {
    const context = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useContext"])(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
}),
"[project]/src/lib/api-client.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ApiError",
    ()=>ApiError,
    "SESSION_MODE_HEADER",
    ()=>SESSION_MODE_HEADER,
    "apiRequest",
    ()=>apiRequest,
    "clearAuthCookie",
    ()=>clearAuthCookie,
    "clearStoredSession",
    ()=>clearStoredSession,
    "getApiBaseUrl",
    ()=>getApiBaseUrl,
    "refreshAccessToken",
    ()=>refreshAccessToken,
    "setAuthCookie",
    ()=>setAuthCookie,
    "submissionPhotoUrl",
    ()=>submissionPhotoUrl
]);
function getApiBaseUrl() {
    if ("TURBOPACK compile-time truthy", 1) {
        return ("TURBOPACK compile-time value", "http://localhost:3001/api/v1").replace(/\/+$/, '');
    }
    //TURBOPACK unreachable
    ;
}
class ApiError extends Error {
    status;
    data;
    constructor(status, message, data){
        super(message), this.status = status, this.data = data;
        this.name = 'ApiError';
    }
}
function setAuthCookie(_token) {
    if (typeof document !== 'undefined') {
        const secure = window.location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = `vyhir_token=1; path=/; max-age=604800; SameSite=Lax${secure}`;
    }
}
function clearAuthCookie() {
    if (typeof document !== 'undefined') {
        document.cookie = 'vyhir_token=; path=/; max-age=0; SameSite=Lax';
    }
}
const SESSION_MODE_HEADER = {
    'X-Session-Mode': 'cookie'
};
function clearStoredSession() {
    if ("TURBOPACK compile-time truthy", 1) return;
    //TURBOPACK unreachable
    ;
}
async function refreshAccessToken() {
    try {
        const res = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...SESSION_MODE_HEADER
            },
            credentials: 'include',
            body: '{}'
        });
        if (!res.ok) return null;
        const data = await res.json();
        if (!data.accessToken) return null;
        localStorage.setItem('vyhir_token', data.accessToken);
        setAuthCookie();
        return data.accessToken;
    } catch  {
        return null;
    }
}
function submissionPhotoUrl(submissionId, photoId) {
    return `${getApiBaseUrl()}/submissions/${submissionId}/photos/${photoId}`;
}
async function apiRequest(endpoint, options = {}) {
    const token = ("TURBOPACK compile-time falsy", 0) ? "TURBOPACK unreachable" : null;
    const headers = {
        'Content-Type': 'application/json',
        ...SESSION_MODE_HEADER,
        ...options.headers
    };
    if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
    ;
    const apiBase = getApiBaseUrl();
    let cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    if (apiBase.endsWith('/api/v1') && cleanEndpoint.startsWith('/api/v1/')) {
        cleanEndpoint = cleanEndpoint.substring('/api/v1'.length);
    }
    const url = endpoint.startsWith('http') ? endpoint : `${apiBase}${cleanEndpoint}`;
    const response = await fetch(url, {
        ...options,
        headers,
        credentials: 'include'
    });
    if (!response.ok) {
        // If unauthorized, attempt silent refresh before clearing credentials
        if (response.status === 401 && ("TURBOPACK compile-time value", "undefined") !== 'undefined' && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/refresh')) //TURBOPACK unreachable
        ;
        let errorDetail = 'An unexpected error occurred';
        let responseData = null;
        try {
            responseData = await response.json();
            errorDetail = responseData.message || responseData.error || errorDetail;
            if (Array.isArray(errorDetail)) {
                errorDetail = errorDetail.join(', ');
            }
        } catch  {
            errorDetail = response.statusText || errorDetail;
        }
        throw new ApiError(response.status, errorDetail, responseData);
    }
    // Handle 204 No Content
    if (response.status === 204) {
        return {};
    }
    return response.json();
}
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__0fn8fyw5b8k-u._.js.map
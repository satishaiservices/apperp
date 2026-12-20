self.__BUILD_MANIFEST = {
  "__rewrites": {
    "afterFiles": [
      {
        "source": "/api-proxy/:path*"
      },
      {
        "source": "/api/v1/:path*"
      },
      {
        "source": "/auth/:path*"
      },
      {
        "source": "/projects/:path*"
      },
      {
        "source": "/submissions/:path*"
      },
      {
        "source": "/activities/:path*"
      },
      {
        "source": "/attendance/:path*"
      },
      {
        "source": "/users/:path*"
      },
      {
        "source": "/dprs/:path*"
      },
      {
        "source": "/audit/:path*"
      }
    ],
    "beforeFiles": [],
    "fallback": []
  },
  "sortedPages": [
    "/_app",
    "/_error"
  ]
};self.__BUILD_MANIFEST_CB && self.__BUILD_MANIFEST_CB()
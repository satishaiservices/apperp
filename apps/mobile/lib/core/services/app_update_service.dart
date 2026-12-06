import 'dart:io';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:open_filex/open_filex.dart';
import 'package:package_info_plus/package_info_plus.dart';

import 'package:civil_erp/core/config/api_config.dart';
import 'package:civil_erp/core/theme/app_theme.dart';

class AppUpdateService {
  static bool _checkedThisSession = false;

  /// Checks `/app/version` once per app launch on Android and prompts the user
  /// to download & install a newer APK if available. Fails silently offline.
  static Future<void> checkForUpdate(BuildContext? context) async {
    if (_checkedThisSession || kIsWeb || !Platform.isAndroid || context == null) {
      return;
    }
    _checkedThisSession = true;

    try {
      final info = await PackageInfo.fromPlatform();
      final currentBuild = int.tryParse(info.buildNumber) ?? 0;

      final dio = Dio(
        BaseOptions(
          connectTimeout: const Duration(seconds: 5),
          receiveTimeout: const Duration(seconds: 5),
        ),
      );

      final response = await dio.get(ApiConfig.appVersion);
      final data = response.data;
      if (data is! Map<String, dynamic>) return;

      final remoteBuild = (data['buildNumber'] as num?)?.toInt() ?? 0;
      final remoteVersion = (data['version'] as String?) ?? '';
      final apkUrl = (data['apkUrl'] as String?)?.trim() ?? '';
      final forceUpdate = data['forceUpdate'] == true;
      final releaseNotes = (data['releaseNotes'] as String?) ?? '';

      if (remoteBuild <= currentBuild || apkUrl.isEmpty || !context.mounted) {
        return;
      }

      await showDialog<void>(
        context: context,
        barrierDismissible: !forceUpdate,
        builder: (ctx) => _AppUpdateDialog(
          currentVersion: '${info.version}+${info.buildNumber}',
          newVersion: '$remoteVersion+$remoteBuild',
          apkUrl: apkUrl,
          forceUpdate: forceUpdate,
          releaseNotes: releaseNotes,
        ),
      );
    } catch (e) {
      debugPrint('AppUpdateService check skipped: $e');
    }
  }
}

class _AppUpdateDialog extends StatefulWidget {
  final String currentVersion;
  final String newVersion;
  final String apkUrl;
  final bool forceUpdate;
  final String releaseNotes;

  const _AppUpdateDialog({
    required this.currentVersion,
    required this.newVersion,
    required this.apkUrl,
    required this.forceUpdate,
    required this.releaseNotes,
  });

  @override
  State<_AppUpdateDialog> createState() => _AppUpdateDialogState();
}

class _AppUpdateDialogState extends State<_AppUpdateDialog> {
  bool _isDownloading = false;
  double _progress = 0;
  String? _error;

  Future<void> _downloadAndInstall() async {
    setState(() {
      _isDownloading = true;
      _progress = 0;
      _error = null;
    });

    try {
      final savePath = '${Directory.systemTemp.path}/karya_setu_update.apk';
      final file = File(savePath);
      if (await file.exists()) {
        await file.delete();
      }

      final dio = Dio(
        BaseOptions(
          connectTimeout: const Duration(seconds: 15),
          receiveTimeout: const Duration(minutes: 5),
          followRedirects: true,
        ),
      );

      await dio.download(
        widget.apkUrl,
        savePath,
        onReceiveProgress: (received, total) {
          if (total > 0 && mounted) {
            setState(() => _progress = received / total);
          }
        },
      );

      final result = await OpenFilex.open(
        savePath,
        type: 'application/vnd.android.package-archive',
      );

      if (result.type != ResultType.done && mounted) {
        setState(() {
          _isDownloading = false;
          _error = 'Could not launch installer: ${result.message}';
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _isDownloading = false;
          _error = 'Download failed: $e';
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: !widget.forceUpdate && !_isDownloading,
      child: AlertDialog(
        title: Row(
          children: [
            Icon(Icons.system_update, color: AppTheme.primaryEmerald),
            const SizedBox(width: 8),
            const Text(
              'App Update Available',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
            ),
          ],
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'A new version (${widget.newVersion}) is ready.\nInstalled: ${widget.currentVersion}',
              style: const TextStyle(fontSize: 13),
            ),
            if (widget.releaseNotes.isNotEmpty) ...[
              const SizedBox(height: 8),
              Text(
                widget.releaseNotes,
                style: TextStyle(fontSize: 12, color: AppTheme.textMuted),
              ),
            ],
            if (_isDownloading) ...[
              const SizedBox(height: 16),
              LinearProgressIndicator(value: _progress > 0 ? _progress : null),
              const SizedBox(height: 6),
              Text(
                _progress > 0
                    ? 'Downloading… ${(_progress * 100).toStringAsFixed(0)}%'
                    : 'Downloading update…',
                style: const TextStyle(fontSize: 12),
              ),
            ],
            if (_error != null) ...[
              const SizedBox(height: 10),
              Text(
                _error!,
                style: const TextStyle(fontSize: 12, color: Colors.red),
              ),
            ],
          ],
        ),
        actions: [
          if (!widget.forceUpdate && !_isDownloading)
            TextButton(
              onPressed: () => Navigator.of(context).pop(),
              child: const Text('Later'),
            ),
          ElevatedButton(
            onPressed: _isDownloading ? null : _downloadAndInstall,
            style: ElevatedButton.styleFrom(
              backgroundColor: AppTheme.primaryEmerald,
              foregroundColor: Colors.white,
            ),
            child: Text(_isDownloading ? 'Downloading...' : 'Update Now'),
          ),
        ],
      ),
    );
  }
}

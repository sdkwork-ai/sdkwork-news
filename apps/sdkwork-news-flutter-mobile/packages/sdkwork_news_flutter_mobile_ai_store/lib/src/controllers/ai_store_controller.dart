import 'package:flutter/foundation.dart';

import '../models/ai_store_entry.dart';
import '../services/ai_store_repository.dart';

class AiStoreController extends ChangeNotifier {
  AiStoreController(this._repository);

  final AiStoreRepository _repository;
  AiStoreKind kind = AiStoreKind.product;
  List<AiStoreEntry> entries = const [];
  Set<String> installedIds = const {};
  Set<String> busyIds = const {};
  String? nextCursor;
  String? query;
  bool hasMore = false;
  bool isLoading = false;
  bool isLoadingMore = false;
  String? errorMessage;

  Future<void> initialize() => _load(reset: true);

  Future<void> retry() => _load(reset: true);

  Future<void> selectKind(AiStoreKind next) async {
    if (kind == next) {
      return;
    }
    kind = next;
    entries = const [];
    nextCursor = null;
    hasMore = false;
    notifyListeners();
    await _load(reset: true);
  }

  Future<void> loadMore() => _load(reset: false);

  Future<void> search(String? value) async {
    final normalized = value?.trim();
    final next = normalized == null || normalized.isEmpty ? null : normalized;
    if (query == next) return;
    query = next;
    entries = const [];
    nextCursor = null;
    hasMore = false;
    notifyListeners();
    await _load(reset: true);
  }

  Future<void> _load({required bool reset}) async {
    if (isLoading || isLoadingMore || (!reset && !hasMore)) {
      return;
    }
    if (reset) {
      isLoading = true;
    } else {
      isLoadingMore = true;
    }
    errorMessage = null;
    notifyListeners();
    try {
      final page = await _repository.list(
        kind: kind,
        cursor: reset ? null : nextCursor,
        pageSize: 20,
        query: query,
      );
      final byId = <String, AiStoreEntry>{
        if (!reset)
          for (final entry in entries) entry.id: entry,
      };
      for (final entry in page.items) {
        byId[entry.id] = entry;
      }
      entries = List.unmodifiable(byId.values);
      nextCursor = page.nextCursor;
      hasMore = page.hasMore;
    } catch (error) {
      errorMessage = '$error';
    } finally {
      isLoading = false;
      isLoadingMore = false;
      notifyListeners();
    }
  }

  Future<void> toggleInstalled(String id) async {
    final entry = entries.where((item) => item.id == id).firstOrNull;
    if (busyIds.contains(id) || entry == null || !entry.installable) {
      return;
    }
    busyIds = Set.unmodifiable({...busyIds, id});
    notifyListeners();
    final next = {...installedIds};
    try {
      if (next.remove(id)) {
        await _repository.uninstall(id);
      } else {
        await _repository.install(id);
        next.add(id);
      }
      installedIds = Set.unmodifiable(next);
      errorMessage = null;
    } catch (error) {
      errorMessage = '$error';
    } finally {
      busyIds = Set.unmodifiable({...busyIds}..remove(id));
    }
    notifyListeners();
  }

  AiStoreSkillInstallerStatus skillInstallerStatus =
      AiStoreSkillInstallerStatus.closed;
  AiStoreEntry? skillInstallerEntry;
  List<AiStoreSkillArtifact> skillArtifacts = const [];
  String? installingArtifactId;

  Future<void> openSkillInstaller(AiStoreEntry entry) async {
    if (entry.kind != AiStoreKind.skill || !entry.installable) {
      return;
    }
    skillInstallerEntry = entry;
    skillInstallerStatus = AiStoreSkillInstallerStatus.loading;
    skillArtifacts = const [];
    installingArtifactId = null;
    notifyListeners();
    try {
      final artifacts = await _repository.listSkillArtifacts(entry.id);
      if (skillInstallerEntry?.id != entry.id ||
          skillInstallerStatus != AiStoreSkillInstallerStatus.loading) {
        return;
      }
      skillArtifacts = List.unmodifiable(artifacts);
      skillInstallerStatus = AiStoreSkillInstallerStatus.ready;
    } catch (_) {
      if (skillInstallerEntry?.id != entry.id) {
        return;
      }
      skillInstallerStatus = AiStoreSkillInstallerStatus.error;
    }
    notifyListeners();
  }

  void closeSkillInstaller() {
    if (skillInstallerStatus == AiStoreSkillInstallerStatus.closed) {
      return;
    }
    skillInstallerStatus = AiStoreSkillInstallerStatus.closed;
    skillInstallerEntry = null;
    skillArtifacts = const [];
    installingArtifactId = null;
    notifyListeners();
  }

  Future<void> installSkillArtifact(AiStoreSkillArtifact artifact) async {
    final entry = skillInstallerEntry;
    if (entry == null ||
        !artifact.published ||
        skillInstallerStatus == AiStoreSkillInstallerStatus.installing) {
      return;
    }
    skillInstallerStatus = AiStoreSkillInstallerStatus.installing;
    installingArtifactId = artifact.id;
    busyIds = Set.unmodifiable({...busyIds, entry.id});
    notifyListeners();
    try {
      await _repository.installSkillArtifact(entry.id, artifact.id);
      installedIds = Set.unmodifiable({...installedIds, entry.id});
      errorMessage = null;
      skillInstallerStatus = AiStoreSkillInstallerStatus.closed;
      skillInstallerEntry = null;
      skillArtifacts = const [];
      installingArtifactId = null;
    } catch (error) {
      errorMessage = '$error';
      skillInstallerStatus = AiStoreSkillInstallerStatus.ready;
      installingArtifactId = null;
    } finally {
      busyIds = Set.unmodifiable({...busyIds}..remove(entry.id));
    }
    notifyListeners();
  }
}

enum AiStoreSkillInstallerStatus {
  closed,
  loading,
  ready,
  error,
  installing,
}

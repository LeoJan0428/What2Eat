import { getFirebaseConfig, isFirebaseConfigured } from '../src/api/firebaseConfig';
import { InMemoryRoomRepository } from '../src/api/inMemoryRoomRepository';
import { YUNTECH_SHOWCASE_RESTAURANTS } from '../src/api/yuntechShowcase';
import { buildRoomShareUrl } from '../src/components/composite/group/GroupLobbyView';
import { createEmptyVetoPayload, YUNTECH_CENTER } from '../src/engine';
import {
  ROOM_TTL_MS,
  type RoomPublicState,
} from '../src/types/room.dto';

describe('多人匿名房間 Repository 與隱私邊界測試 (InMemoryRoomRepository)', () => {
  it('主揪建房、成員加入、即時訂閱同步、滿員限制與過期檢查', async () => {
    let clock = 1_700_000_000_000;
    const repo = new InMemoryRoomRepository({ nowFn: () => clock });

    const created = await repo.createRoom({
      hostToken: 'host-token-1',
      origin: YUNTECH_CENTER,
      travelMode: 'walk',
    });
    expect(created.roomCode).toMatch(/^[A-Z0-9]{4}$/);
    expect(created.status).toBe('lobby');
    expect(created.totalCount).toBe(1);

    const observed: Array<RoomPublicState | null> = [];
    const unsubscribe = repo.subscribeRoom(created.roomCode, (room) => {
      observed.push(room);
    });

    for (let i = 2; i <= 12; i += 1) {
      await repo.joinRoom(created.roomCode, `guest-${i}`);
    }
    expect(observed[observed.length - 1]?.totalCount).toBe(12);

    await expect(
      repo.joinRoom(created.roomCode, 'guest-13'),
    ).rejects.toThrow('12 人上限');

    await expect(
      repo.joinRoom('ZZZZ', 'guest-99'),
    ).rejects.toThrow('找不到房間');

    clock += ROOM_TTL_MS + 1;
    await expect(
      repo.startVetoPhase(created.roomCode, 'host-token-1'),
    ).rejects.toThrow('24 小時');

    unsubscribe();
  });

  it('3 人以上完整流程（lobby -> veto -> voting -> resolved）嚴格保密個人選票且支援強制結算', async () => {
    const repo = new InMemoryRoomRepository();
    const room = await repo.createRoom({
      hostToken: 'host-1',
      origin: YUNTECH_CENTER,
      travelMode: 'walk',
    });
    await repo.joinRoom(room.roomCode, 'guest-2');
    await repo.joinRoom(room.roomCode, 'guest-3');

    const snapshots: RoomPublicState[] = [];
    const unsub = repo.subscribeRoom(room.roomCode, (snap) => {
      if (snap) {
        snapshots.push(snap);
      }
    });

    await repo.startVetoPhase(room.roomCode, 'host-1');
    await repo.submitVeto(room.roomCode, 'host-1', {
      ...createEmptyVetoPayload(),
      excludedCategories: ['fried'],
    });
    const afterTwoVetoes = await repo.submitVeto(room.roomCode, 'guest-2', {
      ...createEmptyVetoPayload(),
      noSpicy: true,
    });
    expect(afterTwoVetoes.vetoSubmittedCount).toBe(2);
    expect(afterTwoVetoes.totalCount).toBe(3);

    // 確認公開快照絕不洩漏個人 veto 明細
    const vetoSnapshotJson = JSON.stringify(afterTwoVetoes);
    expect(vetoSnapshotJson).not.toContain('excludedCategories');
    expect(vetoSnapshotJson).not.toContain('noSpicy');

    // 主揪可強制進入投票（跳過尚未提交的 guest-3）
    const votingRoom = await repo.advanceToVoting(
      room.roomCode,
      'host-1',
      YUNTECH_SHOWCASE_RESTAURANTS,
    );
    expect(votingRoom.status).toBe('voting');
    expect(votingRoom.gameMode).toBe('star_budget');
    expect(votingRoom.candidates.length).toBeGreaterThanOrEqual(3);
    expect(votingRoom.candidates.length).toBeLessThanOrEqual(5);

    const firstId = votingRoom.candidates[0].id;
    const secondId = votingRoom.candidates[1].id;

    await repo.submitStarVote(room.roomCode, 'host-1', { [firstId]: 5 });
    const midVote = await repo.submitStarVote(room.roomCode, 'guest-2', {
      [firstId]: 3,
      [secondId]: 2,
    });
    expect(midVote.votedCount).toBe(2);
    expect(midVote.totalCount).toBe(3);

    // 確認公開快照絕不洩漏個人配票明細
    const votingSnapshotJson = JSON.stringify(midVote);
    expect(votingSnapshotJson).not.toContain('starVotes');
    expect(votingSnapshotJson).not.toContain('"ballots"');

    // 2/3 人投票時由主揪強制提前結算
    const resolved = await repo.settleRoom(room.roomCode, 'host-1');
    expect(resolved.status).toBe('resolved');
    expect(resolved.result?.winner.id).toBe(firstId);
    expect(resolved.result?.totalBallotsCounted).toBe(2);
    expect(snapshots[snapshots.length - 1].status).toBe('resolved');

    unsub();
  });

  it('2 人房間自動分流 5-3-1 切蛋糕並完成開獎', async () => {
    const repo = new InMemoryRoomRepository();
    const room = await repo.createRoom({
      hostToken: 'duo-a',
      origin: YUNTECH_CENTER,
      travelMode: 'scooter',
    });
    await repo.joinRoom(room.roomCode, 'duo-b');
    await repo.startVetoPhase(room.roomCode, 'duo-a');

    const voting = await repo.advanceToVoting(
      room.roomCode,
      'duo-a',
      YUNTECH_SHOWCASE_RESTAURANTS,
    );
    expect(voting.gameMode).toBe('cake_531');
    expect(voting.cake531?.phase).toBe('pick_3');

    const pick3Ids = voting.candidates.slice(0, 3).map((c) => c.id);
    const afterPick3 = await repo.submitCake531Shortlist(
      room.roomCode,
      'duo-a',
      pick3Ids,
    );
    expect(afterPick3.cake531?.phase).toBe('pick_1');

    const finalRoom = await repo.submitCake531FinalPick(
      room.roomCode,
      'duo-b',
      pick3Ids[1],
    );
    expect(finalRoom.status).toBe('resolved');
    expect(finalRoom.result?.method).toBe('cake_531');
    expect(finalRoom.result?.winner.id).toBe(pick3Ids[1]);
  });

  it('平手觸發 tie_breaker 輪盤保底、零交集輪盤與重新開局重置', async () => {
    const repo = new InMemoryRoomRepository({ rngFn: () => 0.1 });
    const room = await repo.createRoom({
      hostToken: 'host-tie',
      origin: YUNTECH_CENTER,
      travelMode: 'walk',
    });
    await repo.joinRoom(room.roomCode, 'g-2');
    await repo.joinRoom(room.roomCode, 'g-3');
    await repo.startVetoPhase(room.roomCode, 'host-tie');

    const voting = await repo.advanceToVoting(
      room.roomCode,
      'host-tie',
      YUNTECH_SHOWCASE_RESTAURANTS,
    );
    const idA = voting.candidates[0].id;
    const idB = voting.candidates[1].id;

    await repo.submitStarVote(room.roomCode, 'host-tie', { [idA]: 5 });
    await repo.submitStarVote(room.roomCode, 'g-2', { [idB]: 5 });

    const afterTieSettle = await repo.settleRoom(room.roomCode, 'host-tie');
    expect(afterTieSettle.status).toBe('voting');
    expect(afterTieSettle.gameMode).toBe('wheel_fallback');
    expect(afterTieSettle.fallbackReason).toBe('tie_breaker');
    expect(afterTieSettle.candidates.map((c) => c.id)).toEqual([idA, idB]);

    const wheelResolved = await repo.spinFallbackWheel(room.roomCode, 'host-tie');
    expect(wheelResolved.status).toBe('resolved');
    expect(wheelResolved.result?.method).toBe('wheel_fallback');
    expect(wheelResolved.result?.fallbackReason).toBe('tie_breaker');

    // 重新開局後清除候選、結果與提交狀態
    const restarted = await repo.restartRoom(room.roomCode, 'host-tie');
    expect(restarted.status).toBe('lobby');
    expect(restarted.gameMode).toBeNull();
    expect(restarted.candidates).toEqual([]);
    expect(restarted.result).toBeNull();
    expect(restarted.vetoSubmittedCount).toBe(0);
    expect(restarted.votedCount).toBe(0);

    // 零交集測試
    await repo.startVetoPhase(room.roomCode, 'host-tie');
    await repo.submitVeto(room.roomCode, 'host-tie', {
      requiredDietary: ['vegetarian', 'gluten_free', 'low_fat'],
      excludedCategories: ['rice', 'noodle', 'bento', 'hotpot', 'light', 'fried'],
      excludedCuisines: ['taiwanese', 'japanese'],
      noSpicy: true,
    });
    const zeroRoom = await repo.advanceToVoting(
      room.roomCode,
      'host-tie',
      YUNTECH_SHOWCASE_RESTAURANTS,
    );
    expect(zeroRoom.gameMode).toBe('wheel_fallback');
    expect(zeroRoom.fallbackReason).toBe('zero_intersection');
    const zeroResolved = await repo.spinFallbackWheel(room.roomCode, 'host-tie');
    expect(zeroResolved.status).toBe('resolved');
    expect(zeroResolved.result?.fallbackReason).toBe('zero_intersection');
  });

  it('正確讀取靜態 EXPO_PUBLIC_FIREBASE_* 環境變數並產生房間分享連結', () => {
    const prevKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
    const prevProject = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;
    const prevAppId = process.env.EXPO_PUBLIC_FIREBASE_APP_ID;
    const prevOrigin = process.env.EXPO_PUBLIC_WEB_ORIGIN;

    try {
      process.env.EXPO_PUBLIC_FIREBASE_API_KEY = ' demo-api-key ';
      process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID = 'demo-project';
      process.env.EXPO_PUBLIC_FIREBASE_APP_ID = '1:123:web:abc';
      process.env.EXPO_PUBLIC_WEB_ORIGIN = 'https://what2eat-demo.vercel.app/';

      const cfg = getFirebaseConfig();
      expect(cfg.apiKey).toBe('demo-api-key');
      expect(cfg.projectId).toBe('demo-project');
      expect(cfg.appId).toBe('1:123:web:abc');
      expect(isFirebaseConfigured()).toBe(true);
      expect(buildRoomShareUrl('K7M9')).toMatch(/\/room\/K7M9$/);
    } finally {
      if (prevKey === undefined) delete process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
      else process.env.EXPO_PUBLIC_FIREBASE_API_KEY = prevKey;

      if (prevProject === undefined) delete process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;
      else process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID = prevProject;

      if (prevAppId === undefined) delete process.env.EXPO_PUBLIC_FIREBASE_APP_ID;
      else process.env.EXPO_PUBLIC_FIREBASE_APP_ID = prevAppId;

      if (prevOrigin === undefined) delete process.env.EXPO_PUBLIC_WEB_ORIGIN;
      else process.env.EXPO_PUBLIC_WEB_ORIGIN = prevOrigin;
    }
  });

  it('支援自訂房內家數、投票中切換家數與換一批、主揪切輪盤與同步開獎鎖定結果', async () => {
    const repo = new InMemoryRoomRepository({ rngFn: () => 0.4 });
    const room = await repo.createRoom({
      hostToken: 'host-sync',
      origin: YUNTECH_CENTER,
      travelMode: 'walk',
      candidateLimit: 10,
    });
    expect(room.candidateLimit).toBe(10);

    await repo.joinRoom(room.roomCode, 'guest-a');
    await repo.joinRoom(room.roomCode, 'guest-b');
    await repo.startVetoPhase(room.roomCode, 'host-sync');

    const voting = await repo.advanceToVoting(
      room.roomCode,
      'host-sync',
      YUNTECH_SHOWCASE_RESTAURANTS,
    );
    expect(voting.candidates).toHaveLength(10);
    expect(voting.eligiblePool).toHaveLength(20);
    expect(voting.gameMode).toBe('star_budget');

    await repo.submitStarVote(room.roomCode, 'host-sync', {
      [voting.candidates[0].id]: 5,
    });

    // 切換家數為 3 家且應重置投票
    const resized = await repo.updateCandidateConfig(room.roomCode, 'host-sync', {
      candidateLimit: 3,
    });
    expect(resized.candidateLimit).toBe(3);
    expect(resized.candidates).toHaveLength(3);
    expect(resized.votedCount).toBe(0);

    // 換一批應切出下一批 3 家
    const rotated = await repo.updateCandidateConfig(room.roomCode, 'host-sync', {
      nextBatch: true,
    });
    expect(rotated.batchOffset).toBe(3);
    expect(rotated.candidates).toHaveLength(3);
    expect(rotated.candidates[0].id).not.toBe(resized.candidates[0].id);

    // 主揪直接切換至命運輪盤並發起同步旋轉
    const wheelMode = await repo.switchToWheelMode(room.roomCode, 'host-sync');
    expect(wheelMode.gameMode).toBe('wheel_fallback');
    expect(wheelMode.fallbackReason).toBe('host_selected');
    expect(wheelMode.wheelSpin).toBeNull();

    const spinning = await repo.startWheelSpin(room.roomCode, 'host-sync');
    expect(spinning.status).toBe('voting');
    expect(spinning.wheelSpin).not.toBeNull();
    const lockedWinnerId = spinning.wheelSpin!.winnerId;
    const lockedBlame = spinning.wheelSpin!.blameMessage;

    const resolved = await repo.spinFallbackWheel(room.roomCode, 'host-sync');
    expect(resolved.status).toBe('resolved');
    expect(resolved.wheelSpin).toBeNull();
    expect(resolved.result?.winner.id).toBe(lockedWinnerId);
    expect(resolved.result?.blameMessage).toBe(lockedBlame);
    expect(resolved.result?.fallbackReason).toBe('host_selected');
  });
});

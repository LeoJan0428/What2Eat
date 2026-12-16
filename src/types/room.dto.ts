import type {
  CuisineType,
  DietaryTag,
  FoodCategory,
  GeoPoint,
  GroupGameMode,
  RestaurantCardDTO,
  RoomStatus,
  TravelMode,
} from './restaurant.dto';

export const ROOM_CODE_LENGTH = 4;
export const ROOM_MAX_PARTICIPANTS = 12;
export const ROOM_TTL_MS = 24 * 60 * 60 * 1000;
export const STAR_BUDGET_PER_PARTICIPANT = 5;
export const CAKE_531_INITIAL_COUNT = 5;
export const CAKE_531_SHORTLIST_COUNT = 3;
export const DEFAULT_ROOM_CANDIDATE_LIMIT = 5;
export const MIN_CANDIDATE_COUNT = 3;
export const MAX_CANDIDATE_COUNT = 20;
export const CANDIDATE_COUNT_PRESETS = [3, 5, 10, 20] as const;

export type RoomFallbackReason =
  | 'zero_intersection'
  | 'tie_breaker'
  | 'host_selected';

export interface RoomWheelSpinState {
  spinId: string;
  winnerId: string;
  blameMessage: string;
  startedAt: number;
  durationMs: number;
}

export interface ParticipantVetoPayload {
  requiredDietary: DietaryTag[];
  excludedCategories: FoodCategory[];
  excludedCuisines: CuisineType[];
  noSpicy: boolean;
}

export type ParticipantStarVote = Record<string, number>;

export interface RoomParticipantPublic {
  guestToken: string;
  seatNumber: number;
  isHost: boolean;
  joinedAt: number;
  hasSubmittedVeto: boolean;
  hasSubmittedVote: boolean;
}

export interface RoomBallotPrivate {
  guestToken: string;
  veto: ParticipantVetoPayload | null;
  starVotes: ParticipantStarVote | null;
  updatedAt: number;
}

export type Cake531Phase = 'pick_3' | 'pick_1' | 'done';

export interface Cake531State {
  phase: Cake531Phase;
  pickerAToken: string;
  pickerBToken: string;
  initialFiveIds: string[];
  shortlistedThreeIds: string[];
  finalWinnerId: string | null;
}

export interface GroupRankingEntry {
  restaurant: RestaurantCardDTO;
  totalStars: number;
  rank: number;
}

export interface GroupDecisionResult {
  winner: RestaurantCardDTO;
  rankings: GroupRankingEntry[];
  method: GroupGameMode;
  blameMessage?: string;
  fallbackReason?: RoomFallbackReason;
  totalBallotsCounted: number;
  resolvedAt: number;
}

export interface RoomPublicState {
  roomCode: string;
  status: RoomStatus;
  hostToken: string;
  createdAt: number;
  expiresAt: number;
  maxParticipants: number;
  origin: GeoPoint;
  travelMode: TravelMode;
  gameMode: GroupGameMode | null;
  participants: RoomParticipantPublic[];
  vetoSubmittedCount: number;
  votedCount: number;
  totalCount: number;
  candidates: RestaurantCardDTO[];
  eligiblePool: RestaurantCardDTO[];
  candidateLimit: number;
  batchOffset: number;
  cake531: Cake531State | null;
  fallbackReason: RoomFallbackReason | null;
  wheelSpin: RoomWheelSpinState | null;
  result: GroupDecisionResult | null;
}

export interface CreateRoomInput {
  hostToken: string;
  origin: GeoPoint;
  travelMode: TravelMode;
  candidateLimit?: number;
}

export interface RoomSnapshotView {
  room: RoomPublicState;
  myParticipant: RoomParticipantPublic | null;
  isHost: boolean;
  isExpired: boolean;
  myVetoSubmitted: boolean;
  myVoteSubmitted: boolean;
}

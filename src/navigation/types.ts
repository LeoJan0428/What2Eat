export type RootStackParamList = {
  Home: undefined;
  Recommend: undefined;
  Decision: { initialTab?: 'tournament' | 'wheel' } | undefined;
  Result: undefined;
  FavoriteStamp: { restaurantId?: string } | undefined;
  RoomPlaceholder: { code?: string } | undefined;
};

import { Linking, Platform } from 'react-native';

export function openExternalUrl(url: string): void {
  if (Platform.OS === 'web') {
    const win = (globalThis as { window?: { open?: (u: string, t: string, f: string) => unknown } }).window;
    if (win && typeof win.open === 'function') {
      win.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
  }
  void Linking.openURL(url);
}

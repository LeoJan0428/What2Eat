import { Platform } from 'react-native';
import type { FeedbackController } from './feedbackTypes';
import { WebFeedbackEngine } from './webFeedback';

export function createFeedbackController(): FeedbackController {
  if (Platform.OS === 'web') {
    return new WebFeedbackEngine();
  }
  const { NativeFeedbackEngine } = require('./nativeFeedback') as typeof import('./nativeFeedback');
  return new NativeFeedbackEngine();
}

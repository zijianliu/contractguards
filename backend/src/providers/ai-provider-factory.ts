import { IAIProvider } from '../types';
import { MockAIProvider } from './mock-ai-provider';
import { AI_PROVIDER } from '../config/env';

export class AIProviderFactory {
  private static instance: IAIProvider;

  static getProvider(): IAIProvider {
    if (!AIProviderFactory.instance) {
      switch (AI_PROVIDER) {
        case 'mock':
        default:
          AIProviderFactory.instance = new MockAIProvider();
          break;
      }
    }
    return AIProviderFactory.instance;
  }

  static setProvider(provider: IAIProvider): void {
    AIProviderFactory.instance = provider;
  }
}

export default AIProviderFactory;

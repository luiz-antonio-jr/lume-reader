import { forwardRef, useImperativeHandle, useMemo, useRef, type ComponentType, type RefAttributes } from 'react';
import { StyleSheet } from 'react-native';
import { WebView, type WebViewProps } from 'react-native-webview';
import type { WebViewMessageEvent } from 'react-native-webview/lib/WebViewTypes';
import type {
  FontFamilyPreference,
  FontLevel,
  LineSpacingLevel,
  MarginLevel,
  ReadingFlow,
  ResolvedColorScheme,
} from '@/domain/entities/reader-preferences';
import {
  parseReaderInboundEvent,
  serializeReaderCommand,
  type ReaderInboundEvent,
  type ReaderOutboundCommand,
} from '@/infrastructure/epub/epub-bridge-protocol';
import { buildEpubReaderHtml } from '@/infrastructure/epub/epub-reader-html';

interface WebViewNativeHandle {
  injectJavaScript(script: string): void;
}

// react-native-webview v14 base .d.ts omits RefAttributes while iOS/Android use forwardRef
const NativeWebView = WebView as unknown as ComponentType<
  WebViewProps & RefAttributes<WebViewNativeHandle>
>;

export interface EpubWebViewHandle {
  sendCommand(command: ReaderOutboundCommand): void;
}

export interface EpubWebViewProps {
  readonly epubBase64: string;
  readonly initialCfi: string | null;
  readonly initialColorScheme: ResolvedColorScheme;
  readonly initialFontLevel: FontLevel;
  readonly initialFontFamily: FontFamilyPreference;
  readonly initialLineSpacing: LineSpacingLevel;
  readonly initialMarginLevel: MarginLevel;
  readonly initialReadingFlow: ReadingFlow;
  readonly readingFlow: ReadingFlow;
  readonly onEvent: (event: ReaderInboundEvent) => void;
}

export const EpubWebView = forwardRef<EpubWebViewHandle, EpubWebViewProps>(function EpubWebView(
  {
    epubBase64,
    initialCfi,
    initialColorScheme,
    initialFontLevel,
    initialFontFamily,
    initialLineSpacing,
    initialMarginLevel,
    initialReadingFlow,
    readingFlow,
    onEvent,
  },
  ref,
) {
  const webViewRef = useRef<WebViewNativeHandle | null>(null);

  // Build HTML once for the current book load so theme/font/layout updates happen live via injected JS
  const html = useMemo(
    () =>
      buildEpubReaderHtml({
        epubBase64,
        initialCfi,
        colorScheme: initialColorScheme,
        fontLevel: initialFontLevel,
        fontFamily: initialFontFamily,
        lineSpacing: initialLineSpacing,
        marginLevel: initialMarginLevel,
        readingFlow: initialReadingFlow,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [epubBase64],
  );

  const source = useMemo(
    () => ({ html, baseUrl: 'about:blank' }),
    [html],
  );

  useImperativeHandle(ref, () => ({
    sendCommand(command: ReaderOutboundCommand) {
      webViewRef.current?.injectJavaScript(serializeReaderCommand(command));
    },
  }));

  const handleMessage = (event: WebViewMessageEvent) => {
    const parsed = parseReaderInboundEvent(event.nativeEvent.data);
    if (parsed) {
      onEvent(parsed);
    }
  };

  return (
    <NativeWebView
      ref={webViewRef}
      originWhitelist={['*']}
      source={source}
      javaScriptEnabled
      domStorageEnabled
      allowFileAccess={false}
      scrollEnabled={readingFlow === 'scrolled'}
      bounces={false}
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}
      onMessage={handleMessage}
      style={styles.webView}
    />
  );
});

const styles = StyleSheet.create({
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});

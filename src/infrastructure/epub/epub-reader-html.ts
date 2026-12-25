import {
  FONT_PRESETS,
  type FontLevel,
  type ResolvedColorScheme,
} from '@/domain/entities/reader-preferences';
import { EPUBJS_SCRIPT, JSZIP_SCRIPT } from './vendor-scripts';

export interface BuildEpubReaderHtmlOptions {
  readonly epubBase64: string;
  readonly initialCfi: string | null;
  readonly colorScheme: ResolvedColorScheme;
  readonly fontLevel: FontLevel;
}

const READER_THEMES = {
  light: {
    background: '#FDF9F3',
    text: '#1C1C18',
    accent: '#953414',
    muted: '#57423C',
    rule: '#DEC0B8',
  },
  dark: {
    background: '#141310',
    text: '#E6E2DC',
    accent: '#FFB59F',
    muted: '#DEC0B8',
    rule: '#57423C',
  },
} as const;

export function buildEpubReaderHtml(options: BuildEpubReaderHtmlOptions): string {
  const initialTheme = READER_THEMES[options.colorScheme];
  const initialConfig = JSON.stringify({
    epubBase64: options.epubBase64,
    initialCfi: options.initialCfi,
    colorScheme: options.colorScheme,
    fontLevel: options.fontLevel,
    themes: READER_THEMES,
    fontPresets: FONT_PRESETS,
  });

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <style>
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background-color: ${initialTheme.background};
      color: ${initialTheme.text};
      -webkit-user-select: none;
      user-select: none;
      touch-action: pan-y;
    }
    #viewer {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background-color: ${initialTheme.background};
    }
    iframe {
      border: none;
      background: transparent;
    }
  </style>
</head>
<body>
  <div id="viewer"></div>
  <script>${JSZIP_SCRIPT}</script>
  <script>${EPUBJS_SCRIPT}</script>
  <script>
    (function () {
      var config = ${initialConfig};
      var state = {
        colorScheme: config.colorScheme,
        fontLevel: config.fontLevel,
        book: null,
        rendition: null,
        chapters: [],
        totalPages: 1,
        locationsReady: false,
      };

      function post(event) {
        if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
          window.ReactNativeWebView.postMessage(JSON.stringify(event));
        }
      }

      function base64ToArrayBuffer(base64) {
        var binary = atob(base64);
        var len = binary.length;
        var bytes = new Uint8Array(len);
        for (var i = 0; i < len; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        return bytes.buffer;
      }

      function flattenToc(items, level, out) {
        if (!Array.isArray(items)) return out;
        for (var i = 0; i < items.length; i++) {
          var item = items[i];
          var href = item.href || '';
          out.push({
            id: String(item.id || ('ch-' + out.length)),
            label: String(item.label || 'Capítulo').trim(),
            href: href,
            level: level,
          });
          if (item.subitems && item.subitems.length > 0) {
            flattenToc(item.subitems, level + 1, out);
          }
        }
        return out;
      }

      function normalizeHref(href) {
        if (!href) return '';
        return String(href).split('#')[0].replace(/^\\/+/, '').toLowerCase();
      }

      function findChapterForHref(href) {
        var target = normalizeHref(href);
        if (!target) return null;
        for (var i = 0; i < state.chapters.length; i++) {
          var ch = state.chapters[i];
          var chNorm = normalizeHref(ch.href);
          if (chNorm === target || target.endsWith(chNorm) || chNorm.endsWith(target)) {
            return ch;
          }
        }
        return null;
      }

      function buildThemeStyles() {
        var palette = config.themes[state.colorScheme] || config.themes.light;
        var preset = config.fontPresets[state.fontLevel] || config.fontPresets[2];
        return {
          body: {
            background: palette.background + ' !important',
            color: palette.text + ' !important',
            'font-family': 'Georgia, "Crimson Pro", "Times New Roman", serif !important',
            'font-size': preset.fontSizePx + 'px !important',
            'line-height': String(preset.lineHeight) + ' !important',
            'padding-top': '20px !important',
            'padding-bottom': '20px !important',
            'padding-left': '24px !important',
            'padding-right': '24px !important',
            margin: '0 !important',
            'box-sizing': 'border-box !important',
          },
          'p, li, blockquote, div, span': {
            color: palette.text + ' !important',
          },
          'h1, h2, h3, h4': {
            color: palette.text + ' !important',
            'font-family': 'Georgia, "Crimson Pro", "Times New Roman", serif !important',
            'line-height': '1.25 !important',
          },
          a: {
            color: palette.accent + ' !important',
            'text-decoration': 'none !important',
          },
          '.chapter-eyebrow': {
            color: palette.accent + ' !important',
          },
          '.chapter-header': {
            'border-bottom-color': palette.rule + ' !important',
          },
          img: {
            'max-width': '100% !important',
            height: 'auto !important',
          },
        };
      }

      function applyTheme() {
        var palette = config.themes[state.colorScheme] || config.themes.light;
        document.documentElement.style.backgroundColor = palette.background;
        document.body.style.backgroundColor = palette.background;
        document.body.style.color = palette.text;
        var viewer = document.getElementById('viewer');
        if (viewer) {
          viewer.style.backgroundColor = palette.background;
        }
        if (state.rendition) {
          state.rendition.themes.register('lume', buildThemeStyles());
          state.rendition.themes.select('lume');
        }
      }

      function extractExcerpt(cfi, chapterTitle) {
        try {
          if (state.book && state.rendition) {
            var contents = state.rendition.getContents();
            if (contents && contents.length > 0 && contents[0].document) {
              var p = contents[0].document.querySelector('p:not(.chapter-eyebrow)');
              if (p && p.textContent) {
                var clean = p.textContent.replace(/\\s+/g, ' ').trim();
                if (clean.length > 0) {
                  return clean.length > 84 ? clean.slice(0, 81) + '...' : clean;
                }
              }
            }
          }
        } catch (err) {
          // Ignore excerpt extraction errors
        }
        return chapterTitle || 'Trecho salvo';
      }

      function emitRelocated(location) {
        if (!location || !location.start) return;
        var cfi = String(location.start.cfi || '');
        var href = location.start.href ? String(location.start.href) : null;
        var chapter = findChapterForHref(href);

        var percentage = 0;
        var currentPage = 1;
        var totalPages = state.totalPages || 1;

        if (state.locationsReady && state.book && state.book.locations && state.book.locations.length() > 0) {
          var rawPct = state.book.locations.percentageFromCfi(cfi);
          if (typeof rawPct === 'number' && isFinite(rawPct)) {
            percentage = Math.max(0, Math.min(100, Math.round(rawPct * 100)));
          }
          var locIdx = state.book.locations.locationFromCfi(cfi);
          if (typeof locIdx === 'number' && isFinite(locIdx)) {
            totalPages = Math.max(1, state.book.locations.length());
            currentPage = Math.max(1, Math.min(totalPages, locIdx + 1));
          }
        } else if (location.start.displayed) {
          currentPage = Math.max(1, location.start.displayed.page || 1);
          totalPages = Math.max(currentPage, location.start.displayed.total || 1);
          percentage = Math.round((currentPage / totalPages) * 100);
        }

        var chapterTitle = chapter ? chapter.label : null;
        var excerpt = extractExcerpt(cfi, chapterTitle);

        post({
          type: 'relocated',
          location: {
            cfi: cfi,
            progressPercent: percentage,
            currentPage: currentPage,
            totalPages: totalPages,
            chapterHref: href,
            chapterTitle: chapterTitle,
            excerpt: excerpt,
          },
        });
      }

      function attachTouchGestures(contents) {
        var doc = contents.document;
        if (!doc) return;
        var startX = 0;
        var startY = 0;
        var startTime = 0;

        doc.addEventListener('touchstart', function (e) {
          if (!e.touches || e.touches.length !== 1) return;
          startX = e.touches[0].clientX;
          startY = e.touches[0].clientY;
          startTime = Date.now();
        }, { passive: true });

        doc.addEventListener('touchend', function (e) {
          if (!e.changedTouches || e.changedTouches.length !== 1) return;
          var target = e.target;
          if (target && target.closest && target.closest('a, button')) {
            return;
          }
          var dx = e.changedTouches[0].clientX - startX;
          var dy = e.changedTouches[0].clientY - startY;
          var elapsed = Date.now() - startTime;

          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5 && elapsed < 700) {
            var dir = dx < 0 ? 'next' : 'prev';
            if (state.rendition) {
              if (dir === 'next') state.rendition.next();
              else state.rendition.prev();
            }
            post({ type: 'swipe', direction: dir });
            return;
          }

          if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && elapsed < 350) {
            post({ type: 'tapCenter' });
          }
        }, { passive: true });
      }

      function handleCommand(cmd) {
        if (!cmd || !cmd.type || !state.rendition) return;
        try {
          switch (cmd.type) {
            case 'nextPage':
              state.rendition.next();
              break;
            case 'prevPage':
              state.rendition.prev();
              break;
            case 'goToHref':
              if (cmd.href) state.rendition.display(cmd.href);
              break;
            case 'goToCfi':
              if (cmd.cfi) state.rendition.display(cmd.cfi);
              break;
            case 'goToPercent':
              if (state.locationsReady && state.book && state.book.locations) {
                var ratio = Math.max(0, Math.min(1, Number(cmd.percent) / 100));
                var cfi = state.book.locations.cfiFromPercentage(ratio);
                if (cfi) state.rendition.display(cfi);
              }
              break;
            case 'setFontLevel':
              state.fontLevel = cmd.fontLevel;
              applyTheme();
              break;
            case 'setColorScheme':
              state.colorScheme = cmd.colorScheme;
              applyTheme();
              break;
          }
        } catch (err) {
          post({ type: 'error', message: String(err && err.message ? err.message : err) });
        }
      }

      window.__lumeReader = { handleCommand: handleCommand };

      function init() {
        try {
          var buffer = base64ToArrayBuffer(config.epubBase64);
          var book = window.ePub(buffer);
          state.book = book;

          var rendition = book.renderTo('viewer', {
            width: '100%',
            height: '100%',
            flow: 'paginated',
            spread: 'none',
            allowScriptedContent: false,
          });
          state.rendition = rendition;

          rendition.hooks.content.register(attachTouchGestures);
          applyTheme();

          rendition.on('relocated', emitRelocated);

          post({ type: 'ready' });

          book.ready
            .then(function () {
              return book.loaded.navigation;
            })
            .then(function (nav) {
              state.chapters = flattenToc(nav && nav.toc ? nav.toc : [], 0, []);
              return rendition.display(config.initialCfi || undefined);
            })
            .then(function () {
              return book.locations.generate(1024);
            })
            .then(function (locs) {
              state.locationsReady = true;
              state.totalPages = Math.max(1, Array.isArray(locs) ? locs.length : book.locations.length());
              post({
                type: 'bookLoaded',
                totalPages: state.totalPages,
                chapters: state.chapters,
              });
              if (rendition.currentLocation && rendition.currentLocation()) {
                emitRelocated(rendition.currentLocation());
              }
            })
            .catch(function (err) {
              post({ type: 'error', message: String(err && err.message ? err.message : err) });
            });
        } catch (err) {
          post({ type: 'error', message: String(err && err.message ? err.message : err) });
        }
      }

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
      } else {
        init();
      }
    })();
  </script>
</body>
</html>`;
}

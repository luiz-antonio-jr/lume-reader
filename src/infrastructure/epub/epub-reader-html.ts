import {
  FONT_PRESETS,
  LINE_SPACING_VALUES,
  MARGIN_VALUES_PX,
  type FontFamilyPreference,
  type FontLevel,
  type LineSpacingLevel,
  type MarginLevel,
  type ReadingFlow,
  type ResolvedColorScheme,
} from '@/domain/entities/reader-preferences';
import { EPUBJS_SCRIPT, JSZIP_SCRIPT } from './vendor-scripts';

export interface BuildEpubReaderHtmlOptions {
  readonly epubBase64: string;
  readonly initialCfi: string | null;
  readonly colorScheme: ResolvedColorScheme;
  readonly fontLevel: FontLevel;
  readonly fontFamily?: FontFamilyPreference;
  readonly lineSpacing?: LineSpacingLevel;
  readonly marginLevel?: MarginLevel;
  readonly readingFlow?: ReadingFlow;
}

const READER_THEMES = {
  light: {
    background: '#FDF9F3',
    text: '#1C1C18',
    accent: '#953414',
    muted: '#57423C',
    rule: '#DEC0B8',
    selectionBg: '#FBDCD3',
    highlights: {
      amber: '#FCECC9',
      terracotta: '#FBDCD3',
      olive: '#E8EED6',
      teal: '#D8EEF2',
    },
  },
  sepia: {
    background: '#F1EDE7',
    text: '#2D241C',
    accent: '#8C3316',
    muted: '#5F4E42',
    rule: '#CFC2B2',
    selectionBg: '#F4CFC4',
    highlights: {
      amber: '#F5DFB5',
      terracotta: '#F4CFC4',
      olive: '#DFDFC2',
      teal: '#CEE2E4',
    },
  },
  dark: {
    background: '#141310',
    text: '#E6E2DC',
    accent: '#FFB59F',
    muted: '#DEC0B8',
    rule: '#57423C',
    selectionBg: '#57423C',
    highlights: {
      amber: '#3E3019',
      terracotta: '#47271E',
      olive: '#2F351F',
      teal: '#1B363D',
    },
  },
} as const;

const FONT_FAMILY_STACKS = {
  serif: 'Georgia, "Crimson Pro", "Times New Roman", serif',
  sans: '-apple-system, BlinkMacSystemFont, "Commissioner", Roboto, sans-serif',
  dyslexic: 'Verdana, Arial, "Atkinson Hyperlegible", sans-serif',
} as const;

export function buildEpubReaderHtml(options: BuildEpubReaderHtmlOptions): string {
  const initialTheme = READER_THEMES[options.colorScheme];
  const initialConfig = JSON.stringify({
    epubBase64: options.epubBase64,
    initialCfi: options.initialCfi,
    colorScheme: options.colorScheme,
    fontLevel: options.fontLevel,
    fontFamily: options.fontFamily ?? 'serif',
    lineSpacing: options.lineSpacing ?? 'normal',
    marginLevel: options.marginLevel ?? 'normal',
    readingFlow: options.readingFlow ?? 'paginated',
    themes: READER_THEMES,
    fontPresets: FONT_PRESETS,
    fontFamilyStacks: FONT_FAMILY_STACKS,
    lineSpacingValues: LINE_SPACING_VALUES,
    marginValuesPx: MARGIN_VALUES_PX,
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
        fontFamily: config.fontFamily,
        lineSpacing: config.lineSpacing,
        marginLevel: config.marginLevel,
        readingFlow: config.readingFlow,
        appliedFlow: config.readingFlow === 'scrolled' ? 'scrolled-doc' : 'paginated',
        hasActiveSelection: false,
        lastSelectionKey: '',
        book: null,
        rendition: null,
        chapters: [],
        highlights: [],
        renderedHighlightCfis: [],
        renderedHighlightsSignature: '',
        touchedHighlightId: null,
        touchedHighlightAt: 0,
        lastHighlightHandledAt: 0,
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
        var stack = config.fontFamilyStacks[state.fontFamily] || config.fontFamilyStacks.serif;
        var lineHeight = config.lineSpacingValues[state.lineSpacing] || preset.lineHeight;
        var marginPx = config.marginValuesPx[state.marginLevel] || 24;
        var isDyslexic = state.fontFamily === 'dyslexic';

        return {
          body: {
            background: palette.background + ' !important',
            color: palette.text + ' !important',
            'font-family': stack + ' !important',
            'font-size': preset.fontSizePx + 'px !important',
            'line-height': String(lineHeight) + ' !important',
            'letter-spacing': isDyslexic ? '0.03em !important' : '0 !important',
            'word-spacing': isDyslexic ? '0.08em !important' : 'normal !important',
            'padding-top': '28px !important',
            'padding-bottom': '28px !important',
            'padding-left': marginPx + 'px !important',
            'padding-right': marginPx + 'px !important',
            margin: '0 !important',
            'box-sizing': 'border-box !important',
            '-webkit-user-select': 'text !important',
            'user-select': 'text !important',
            '-webkit-touch-callout': 'none !important',
          },
          '::selection': {
            background: palette.selectionBg + ' !important',
            color: palette.text + ' !important',
          },
          'p, li, blockquote, div, span': {
            color: palette.text + ' !important',
          },
          'h1, h2, h3, h4': {
            color: palette.text + ' !important',
            'font-family': stack + ' !important',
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
          if (typeof state.rendition.flow === 'function') {
            var targetFlow = state.readingFlow === 'scrolled' ? 'scrolled-doc' : 'paginated';
            if (targetFlow !== state.appliedFlow) {
              state.appliedFlow = targetFlow;
              state.rendition.flow(targetFlow);
            }
          }
          renderHighlights();
        }
      }

      function clearSelectionInContents() {
        try {
          state.hasActiveSelection = false;
          state.lastSelectionKey = '';
          if (!state.rendition) return;
          var contents = state.rendition.getContents();
          if (!contents) return;
          for (var i = 0; i < contents.length; i++) {
            var win = contents[i].window;
            if (win && win.getSelection) {
              var sel = win.getSelection();
              if (sel) sel.removeAllRanges();
            }
          }
        } catch (err) {
          // Ignore selection clearing errors
        }
      }

      function renderHighlights() {
        if (!state.rendition || !state.rendition.annotations) return;
        try {
          var sigParts = [state.colorScheme];
          for (var s = 0; s < state.highlights.length; s++) {
            var item = state.highlights[s];
            sigParts.push(item.id + '|' + item.cfiRange + '|' + item.color);
          }
          var nextSignature = sigParts.join(';;');
          if (nextSignature === state.renderedHighlightsSignature) {
            return;
          }

          for (var i = 0; i < state.renderedHighlightCfis.length; i++) {
            state.rendition.annotations.remove(state.renderedHighlightCfis[i], 'highlight');
          }
          state.renderedHighlightCfis = [];
          var palette = config.themes[state.colorScheme] || config.themes.light;

          for (var j = 0; j < state.highlights.length; j++) {
            (function (hl) {
              var fill = (palette.highlights && palette.highlights[hl.color]) || palette.highlights.amber;
              state.rendition.annotations.highlight(
                hl.cfiRange,
                { id: hl.id },
                function (e) {
                  if (e && e.type === 'touchstart') {
                    state.touchedHighlightId = hl.id;
                    state.touchedHighlightAt = Date.now();
                    return;
                  }
                  if (Date.now() - state.lastHighlightHandledAt < 500) {
                    return;
                  }
                  state.lastHighlightHandledAt = Date.now();
                  post({ type: 'highlightClicked', id: hl.id });
                },
                'lume-hl',
                {
                  fill: fill,
                  'fill-opacity': state.colorScheme === 'dark' ? '0.45' : '0.72',
                  'mix-blend-mode': state.colorScheme === 'dark' ? 'normal' : 'multiply',
                }
              );
              state.renderedHighlightCfis.push(hl.cfiRange);
            })(state.highlights[j]);
          }
          state.renderedHighlightsSignature = nextSignature;
        } catch (err) {
          // Ignore annotation errors on unloaded sections
        }
      }

      function extractExcerpt(chapterTitle) {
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
        var excerpt = extractExcerpt(chapterTitle);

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
        var win = contents.window;
        if (!doc) return;
        var startX = 0;
        var startY = 0;
        var startTime = 0;
        var hadSelectionOnTouchStart = false;
        var selectionTimer = null;
        var lastTouchEndAt = 0;
        var longPressTimer = null;
        var longPressTriggered = false;
        var lastLongPressAt = 0;

        function cancelLongPress() {
          if (longPressTimer) {
            clearTimeout(longPressTimer);
            longPressTimer = null;
          }
        }

        function resolveTapZone(touchClientX) {
          try {
            var containerEl = document.querySelector('#viewer .epub-container');
            var viewerEl = document.getElementById('viewer');
            var viewW =
              (containerEl && containerEl.clientWidth) ||
              (viewerEl && viewerEl.clientWidth) ||
              window.innerWidth ||
              0;
            if (!viewW) {
              return 'tapRight';
            }
            var scrollLeft = containerEl ? containerEl.scrollLeft : 0;
            var localX = touchClientX - scrollLeft;
            if (localX < 0 || localX > viewW) {
              localX = ((touchClientX % viewW) + viewW) % viewW;
            }
            var ratio = localX / viewW;
            return ratio < 0.30 ? 'tapLeft' : 'tapRight';
          } catch (err) {
            return 'tapRight';
          }
        }

        // Suppress native context menu so our floating editorial toolbar handles selection cleanly
        doc.addEventListener('contextmenu', function (e) {
          e.preventDefault();
        });

        doc.addEventListener('selectionchange', function () {
          if (selectionTimer) {
            clearTimeout(selectionTimer);
          }
          selectionTimer = setTimeout(function () {
            try {
              var sel = win && win.getSelection ? win.getSelection() : null;
              if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
                if (state.hasActiveSelection) {
                  state.hasActiveSelection = false;
                  state.lastSelectionKey = '';
                  post({ type: 'selectionCleared' });
                }
                return;
              }
              var text = String(sel.toString() || '').replace(/\\s+/g, ' ').trim();
              if (text.length === 0) {
                if (state.hasActiveSelection) {
                  state.hasActiveSelection = false;
                  state.lastSelectionKey = '';
                  post({ type: 'selectionCleared' });
                }
                return;
              }
              var range = sel.getRangeAt(0);
              var cfiRange = contents.cfiFromRange ? String(contents.cfiFromRange(range)) : '';
              if (!cfiRange) return;
              var key = cfiRange + '|' + text;
              if (key === state.lastSelectionKey) return;
              state.hasActiveSelection = true;
              state.lastSelectionKey = key;
              post({ type: 'textSelected', cfiRange: cfiRange, text: text });
            } catch (err) {
              // Ignore transient selection range errors while handles are moving
            }
          }, 220);
        });

        doc.addEventListener('touchstart', function (e) {
          if (!e.touches || e.touches.length !== 1) return;
          cancelLongPress();
          longPressTriggered = false;
          if (state.touchedHighlightId && Date.now() - state.touchedHighlightAt > 500) {
            state.touchedHighlightId = null;
          }
          startX = e.touches[0].clientX;
          startY = e.touches[0].clientY;
          startTime = Date.now();
          var sel = win && win.getSelection ? win.getSelection() : null;
          hadSelectionOnTouchStart = Boolean(
            state.hasActiveSelection || (sel && sel.rangeCount > 0 && !sel.isCollapsed),
          );
          var target = e.target;
          var isInteractive = Boolean(target && target.closest && target.closest('a, button'));
          if (!hadSelectionOnTouchStart && !isInteractive) {
            longPressTimer = setTimeout(function () {
              longPressTimer = null;
              longPressTriggered = true;
              lastLongPressAt = Date.now();
              post({ type: 'longPress' });
            }, 450);
          }
        }, { passive: true });

        doc.addEventListener('touchmove', function (e) {
          if (!e.touches || e.touches.length !== 1) {
            cancelLongPress();
            return;
          }
          var t = e.touches[0];
          if (Math.abs(t.clientX - startX) > 16 || Math.abs(t.clientY - startY) > 16) {
            cancelLongPress();
          }
        }, { passive: true });

        doc.addEventListener('touchcancel', function () {
          cancelLongPress();
        }, { passive: true });

        doc.addEventListener('touchend', function (e) {
          cancelLongPress();
          if (!e.changedTouches || e.changedTouches.length !== 1) return;
          lastTouchEndAt = Date.now();
          if (longPressTriggered) {
            longPressTriggered = false;
            return;
          }
          var target = e.target;
          if (target && target.closest && target.closest('a, button')) {
            return;
          }
          var sel = win && win.getSelection ? win.getSelection() : null;
          if (hadSelectionOnTouchStart || (sel && String(sel.toString()).trim().length > 0)) {
            return;
          }

          var dx = e.changedTouches[0].clientX - startX;
          var dy = e.changedTouches[0].clientY - startY;
          var elapsed = Date.now() - startTime;

          if (
            state.readingFlow === 'paginated' &&
            Math.abs(dx) > 50 &&
            Math.abs(dx) > Math.abs(dy) * 1.6 &&
            elapsed < 450
          ) {
            state.touchedHighlightId = null;
            var dir = dx < 0 ? 'next' : 'prev';
            if (state.rendition) {
              if (dir === 'next') state.rendition.next();
              else state.rendition.prev();
            }
            post({ type: 'swipe', direction: dir });
            return;
          }

          if (Math.abs(dx) < 20 && Math.abs(dy) < 20 && elapsed < 450) {
            if (state.touchedHighlightId && Date.now() - state.touchedHighlightAt < 500) {
              var hlId = state.touchedHighlightId;
              state.touchedHighlightId = null;
              state.lastHighlightHandledAt = Date.now();
              post({ type: 'highlightClicked', id: hlId });
              return;
            }
            post({ type: resolveTapZone(e.changedTouches[0].clientX) });
          }
        }, { passive: true });

        doc.addEventListener('click', function (e) {
          if (Date.now() - lastTouchEndAt < 600 || Date.now() - lastLongPressAt < 800) {
            return;
          }
          var target = e.target;
          if (target && target.closest && target.closest('a, button')) {
            return;
          }
          var sel = win && win.getSelection ? win.getSelection() : null;
          if (state.hasActiveSelection || (sel && sel.rangeCount > 0 && !sel.isCollapsed)) {
            return;
          }
          if (Date.now() - state.lastHighlightHandledAt < 500) {
            return;
          }
          post({ type: resolveTapZone(e.clientX) });
        });
      }

      function runBookSearch(query) {
        var q = String(query || '').trim();
        if (!state.book || q.length < 2) {
          post({ type: 'searchResults', query: q, results: [] });
          return;
        }
        var spineItems = state.book.spine && state.book.spine.spineItems ? state.book.spine.spineItems : [];
        var jobs = spineItems.map(function (item) {
          return item
            .load(state.book.load.bind(state.book))
            .then(function () {
              var found = item.find(q) || [];
              var ch = findChapterForHref(item.href);
              var mapped = found.slice(0, 12).map(function (hit, idx) {
                return {
                  id: String(item.index || 0) + '-' + idx,
                  cfi: String(hit.cfi || ''),
                  chapterHref: item.href ? String(item.href) : null,
                  chapterTitle: ch ? ch.label : 'Capítulo',
                  excerpt: String(hit.excerpt || '').replace(/\\s+/g, ' ').trim(),
                };
              });
              item.unload();
              return mapped;
            })
            .catch(function () {
              return [];
            });
        });

        Promise.all(jobs).then(function (groups) {
          var results = [];
          for (var i = 0; i < groups.length; i++) {
            for (var j = 0; j < groups[i].length; j++) {
              results.push(groups[i][j]);
              if (results.length >= 40) break;
            }
            if (results.length >= 40) break;
          }
          post({ type: 'searchResults', query: q, results: results });
        });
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
            case 'applyAppearance':
              if (cmd.appearance) {
                state.colorScheme = cmd.appearance.colorScheme;
                state.fontLevel = cmd.appearance.fontLevel;
                state.fontFamily = cmd.appearance.fontFamily;
                state.lineSpacing = cmd.appearance.lineSpacing;
                state.marginLevel = cmd.appearance.marginLevel;
                state.readingFlow = cmd.appearance.readingFlow;
                applyTheme();
              }
              break;
            case 'syncHighlights':
              state.highlights = Array.isArray(cmd.highlights) ? cmd.highlights : [];
              renderHighlights();
              break;
            case 'searchBook':
              runBookSearch(cmd.query);
              break;
            case 'clearSelection':
              clearSelectionInContents();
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
            flow: state.readingFlow === 'scrolled' ? 'scrolled-doc' : 'paginated',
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
              renderHighlights();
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

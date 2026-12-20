// CodeMirror 6-editor för C++. Radnummer, syntaxfärgning, automatisk indentering,
// stängning av parenteser/citattecken, autocomplete, ångra/gör om och markering
// av rader med kompileringsfel.
import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import { EditorState, Compartment, StateEffect, StateField, RangeSetBuilder } from '@codemirror/state';
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  drawSelection,
  Decoration,
  type DecorationSet,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab, undo, redo, insertTab } from '@codemirror/commands';
import { cpp } from '@codemirror/lang-cpp';
import { indentOnInput, bracketMatching, syntaxHighlighting, defaultHighlightStyle, indentUnit } from '@codemirror/language';
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete';
import { oneDark } from '@codemirror/theme-one-dark';
import { cppCompletions } from './completions';
import { useResolvedTheme } from '../lib/theme';
import { useAppState } from '../lib/store';

export interface CodeEditorHandle {
  insert(text: string, cursorOffset?: number): void;
  undo(): void;
  redo(): void;
  tab(): void;
  focus(): void;
  getValue(): string;
  setValue(v: string): void;
}

interface Props {
  value: string;
  onChange?: (v: string) => void;
  readOnly?: boolean;
  errorLines?: number[];
  highlightLines?: number[];
  onLineClick?: (line: number) => void;
  minHeight?: number;
  ariaLabel?: string;
  /** Kodförslag medan man skriver. Av i prov. */
  autocomplete?: boolean;
}

const setMarks = StateEffect.define<{ errors: number[]; highlights: number[] }>();
const errorLine = Decoration.line({ class: 'cm-errorLine' });
const markLine = Decoration.line({ class: 'cm-markLine' });

const marksField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    deco = deco.map(tr.changes);
    for (const e of tr.effects) {
      if (e.is(setMarks)) {
        const b = new RangeSetBuilder<Decoration>();
        const lines = new Map<number, Decoration>();
        e.value.highlights.forEach((n) => lines.set(n, markLine));
        e.value.errors.forEach((n) => lines.set(n, errorLine));
        [...lines.keys()]
          .sort((a, c) => a - c)
          .forEach((n) => {
            if (n >= 1 && n <= tr.state.doc.lines) {
              const l = tr.state.doc.line(n);
              b.add(l.from, l.from, lines.get(n)!);
            }
          });
        deco = b.finish();
      }
    }
    return deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

const lightTheme = EditorView.theme({}, { dark: false });

export const CodeEditor = forwardRef<CodeEditorHandle, Props>(function CodeEditor(
  { value, onChange, readOnly = false, errorLines = [], highlightLines = [], onLineClick, minHeight = 180, ariaLabel, autocomplete = true },
  ref,
) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const themeComp = useRef(new Compartment());
  const sizeComp = useRef(new Compartment());
  const roComp = useRef(new Compartment());
  const acComp = useRef(new Compartment());
  const acExt = (on: boolean) => (on ? autocompletion({ override: cppCompletions, activateOnTyping: true, maxRenderedOptions: 12 }) : []);
  const onChangeRef = useRef(onChange);
  const onLineClickRef = useRef(onLineClick);
  onChangeRef.current = onChange;
  onLineClickRef.current = onLineClick;
  const theme = useResolvedTheme();
  const fontSize = useAppState().settings.fontSize;

  const themeExt = (t: string) => (t === 'dark' ? [oneDark] : [lightTheme, syntaxHighlighting(defaultHighlightStyle)]);
  const sizeExt = (px: number) =>
    EditorView.theme({
      '&': { fontSize: `${px}px` },
      '.cm-content': { minHeight: `${minHeight}px` },
      '.cm-gutters': { minHeight: `${minHeight}px` },
    });
  const roExt = (ro: boolean) => [EditorState.readOnly.of(ro), EditorView.editable.of(!ro)];

  useEffect(() => {
    if (!host.current) return;
    const v = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(),
          highlightActiveLineGutter(),
          highlightActiveLine(),
          history(),
          drawSelection(),
          indentUnit.of('    '),
          EditorState.tabSize.of(4),
          indentOnInput(),
          bracketMatching(),
          closeBrackets(),
          acComp.current.of(acExt(autocomplete)),
          cpp(),
          keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, ...completionKeymap, indentWithTab]),
          EditorView.lineWrapping,
          marksField,
          themeComp.current.of(themeExt(theme)),
          sizeComp.current.of(sizeExt(fontSize)),
          roComp.current.of(roExt(readOnly)),
          EditorView.contentAttributes.of({
            autocapitalize: 'off',
            autocorrect: 'off',
            spellcheck: 'false',
            'aria-label': ariaLabel ?? 'C++-kod',
          }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) onChangeRef.current?.(u.state.doc.toString());
          }),
          EditorView.domEventHandlers({
            mousedown(e, v2) {
              if (!onLineClickRef.current) return false;
              const pos = v2.posAtCoords({ x: e.clientX, y: e.clientY });
              if (pos == null) return false;
              onLineClickRef.current(v2.state.doc.lineAt(pos).number);
              return false;
            },
          }),
        ],
      }),
    });
    view.current = v;
    return () => v.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    view.current?.dispatch({ effects: themeComp.current.reconfigure(themeExt(theme)) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme]);
  useEffect(() => {
    view.current?.dispatch({ effects: sizeComp.current.reconfigure(sizeExt(fontSize)) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fontSize]);
  useEffect(() => {
    view.current?.dispatch({ effects: roComp.current.reconfigure(roExt(readOnly)) });
  }, [readOnly]);

  useEffect(() => {
    view.current?.dispatch({ effects: acComp.current.reconfigure(acExt(autocomplete)) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autocomplete]);
  useEffect(() => {
    const v = view.current;
    if (v && v.state.doc.toString() !== value) {
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } });
    }
  }, [value]);
  const marksKey = errorLines.join(',') + '|' + highlightLines.join(',');
  useEffect(() => {
    view.current?.dispatch({ effects: setMarks.of({ errors: errorLines, highlights: highlightLines }) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marksKey]);

  useImperativeHandle(ref, () => ({
    insert(text, cursorOffset) {
      const v = view.current;
      if (!v) return;
      const sel = v.state.selection.main;
      const anchor = sel.from + (cursorOffset ?? text.length);
      v.dispatch({ changes: { from: sel.from, to: sel.to, insert: text }, selection: { anchor }, scrollIntoView: true, userEvent: 'input' });
      v.focus();
    },
    undo() {
      if (view.current) undo(view.current);
    },
    redo() {
      if (view.current) redo(view.current);
    },
    tab() {
      if (view.current) insertTab(view.current);
    },
    focus() {
      view.current?.focus();
    },
    getValue() {
      return view.current?.state.doc.toString() ?? '';
    },
    setValue(v: string) {
      const ed = view.current;
      if (ed) ed.dispatch({ changes: { from: 0, to: ed.state.doc.length, insert: v } });
    },
  }));

  return <div className={`code-editor${readOnly ? ' readonly' : ''}`} ref={host} />;
});

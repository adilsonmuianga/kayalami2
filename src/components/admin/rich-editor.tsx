'use client';

import { EditorContent, useEditor, type JSONContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Bold, Italic, List, ListOrdered, Quote, Redo2, Undo2 } from 'lucide-react';

const allowedNodes = new Set(['doc', 'paragraph', 'text', 'heading', 'bulletList', 'orderedList', 'listItem', 'blockquote', 'hardBreak', 'horizontalRule']);
const allowedMarks = new Set(['bold', 'italic', 'strike', 'code']);

export function parseRichContent(value: string): JSONContent {
  try {
    const parsed: unknown = JSON.parse(value);
    const valid = (node: unknown, depth = 0): node is JSONContent => {
      if (!node || typeof node !== 'object' || depth > 20) return false;
      const item = node as JSONContent;
      if (!item.type || !allowedNodes.has(item.type)) return false;
      if (item.text !== undefined && typeof item.text !== 'string') return false;
      if (item.marks?.some((mark) => !allowedMarks.has(mark.type))) return false;
      return !item.content || (Array.isArray(item.content) && item.content.every((child) => valid(child, depth + 1)));
    };
    if (valid(parsed) && parsed.type === 'doc') return parsed;
  } catch { /* Existing plain text remains editable. */ }
  return { type: 'doc', content: value.split('\n').map((text) => ({ type: 'paragraph', content: text ? [{ type: 'text', text }] : [] })) };
}

export function RichEditor({ value, onChange, id, disabled = false }: { value: string; onChange: (value: string) => void; id: string; disabled?: boolean }) {
  const editor = useEditor({ extensions: [StarterKit.configure({ codeBlock: false, link: false, underline: false })], immediatelyRender: false, shouldRerenderOnTransaction: true, content: parseRichContent(value), editable: !disabled, editorProps: { attributes: { id, role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Conteúdo editorial' } }, onUpdate: ({ editor }) => onChange(JSON.stringify(editor.getJSON())) });
  return <div className="adm-rich-editor"><div className="adm-editor-toolbar" role="group" aria-label="Formatação do conteúdo"><button type="button" aria-label="Negrito" aria-pressed={editor?.isActive('bold') ?? false} disabled={!editor || disabled} onClick={() => editor?.chain().focus().toggleBold().run()}><Bold size={17} /></button><button type="button" aria-label="Itálico" aria-pressed={editor?.isActive('italic') ?? false} disabled={!editor || disabled} onClick={() => editor?.chain().focus().toggleItalic().run()}><Italic size={17} /></button><button type="button" aria-label="Subtítulo" aria-pressed={editor?.isActive('heading', { level: 2 }) ?? false} disabled={!editor || disabled} onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}>H2</button><button type="button" aria-label="Lista com marcadores" aria-pressed={editor?.isActive('bulletList') ?? false} disabled={!editor || disabled} onClick={() => editor?.chain().focus().toggleBulletList().run()}><List size={17} /></button><button type="button" aria-label="Lista numerada" aria-pressed={editor?.isActive('orderedList') ?? false} disabled={!editor || disabled} onClick={() => editor?.chain().focus().toggleOrderedList().run()}><ListOrdered size={17} /></button><button type="button" aria-label="Citação" aria-pressed={editor?.isActive('blockquote') ?? false} disabled={!editor || disabled} onClick={() => editor?.chain().focus().toggleBlockquote().run()}><Quote size={17} /></button><span className="adm-toolbar-spacer" /><button type="button" aria-label="Anular" disabled={!editor || !editor.can().undo() || disabled} onClick={() => editor?.chain().focus().undo().run()}><Undo2 size={17} /></button><button type="button" aria-label="Refazer" disabled={!editor || !editor.can().redo() || disabled} onClick={() => editor?.chain().focus().redo().run()}><Redo2 size={17} /></button></div><EditorContent editor={editor} /><p className="adm-editor-help">Texto e formatação guardados em estrutura segura. Não é permitido inserir código.</p></div>;
}

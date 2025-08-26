import React, { useState, useRef, useImperativeHandle, forwardRef, useEffect } from 'react';
import { Card, Button, Input, Space, Slider, Select, Row, Col, Modal } from 'antd';
import { DndContext, closestCenter } from '@dnd-kit/core';
import { arrayMove, SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import dynamicApi from '@/services/dynamicApi';
import { MenuFoldOutlined, MenuUnfoldOutlined, BoldOutlined, ItalicOutlined, UnderlineOutlined, FontColorsOutlined, AlignLeftOutlined, AlignCenterOutlined, AlignRightOutlined, OrderedListOutlined, UnorderedListOutlined, LinkOutlined, DeleteOutlined, CopyOutlined, DragOutlined, PictureOutlined, BorderOutlined, BgColorsOutlined, ColumnWidthOutlined, MinusOutlined, FontSizeOutlined } from '@ant-design/icons';

const BLOCK_TYPES = [
  { type: 'text', label: 'Text' },
  { type: 'image', label: 'Image' },
  { type: 'button', label: 'Button' },
  { type: 'divider', label: 'Divider' },
  { type: 'table', label: 'Table' },
];

const FONT_SIZES = [12, 14, 16, 18, 20, 24, 28, 32];
const ALIGNMENTS = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
];

const FONT_FAMILIES = [
  { value: 'Arial, sans-serif', label: 'Arial' },
  { value: 'Georgia, serif', label: 'Georgia' },
  { value: 'Tahoma, Geneva, sans-serif', label: 'Tahoma' },
  { value: 'Times New Roman, Times, serif', label: 'Times New Roman' },
  { value: 'Verdana, Geneva, sans-serif', label: 'Verdana' },
];

const getDefaultBlock = (type, rows = 2, cols = 2) => {
  switch (type) {
    case 'text':
      return { type, content: 'Edit me!', fontSize: 16, color: '#222', align: 'left' };
    case 'image':
      return { type, src: '', alt: 'Image', width: 300 };
    case 'button':
      return { type, label: 'Click Me', url: '#', color: '#1677ff', textColor: '#000', borderRadius: 4 };
    case 'divider':
      return { type, lineColor: '#eee', lineWidth: 1 };
    case 'table':
      return { type, rows, cols };
    default:
      return { type };
  }
};

function highlightMergeTags(text, highlight) {
  if (!highlight) return text;
  // Replace all {{...}} with a span
  return text.split(/(\{\{[^}]+\}\})/g).map((part, i) => {
    if (/^\{\{[^}]+\}\}$/.test(part)) {
      return <span key={i} style={{ background: '#ffe58f', borderRadius: 2, padding: '0 2px' }}>{part}</span>;
    }
    return part;
  });
}

// Floating toolbar for text blocks
function TextBlockToolbar({ block, onChange, onDelete, onDuplicate, onDrag, anchorRef, containerRef, textareaRef }) {
  const [toolbarPos, setToolbarPos] = useState({ top: 0, left: 0, width: 0 });
  const toolbarRef = useRef();
  const selectionRef = useRef({ start: null, end: null });

  useEffect(() => {
    if (anchorRef.current && containerRef?.current) {
      const blockRect = anchorRef.current.getBoundingClientRect();
      const containerRect = containerRef.current.getBoundingClientRect();
      setToolbarPos({
        top: blockRect.bottom - containerRect.top + 4,
        left: blockRect.left - containerRect.left,
        width: blockRect.width,
      });
    }
  }, [anchorRef, containerRef, block]);

  useEffect(() => {
    if (textareaRef?.current && block) {
      const el = textareaRef.current.resizableTextArea?.textArea || textareaRef.current.input;
      const saveSelection = () => {
        selectionRef.current = { start: el.selectionStart, end: el.selectionEnd };
      };
      el.addEventListener('mousedown', saveSelection);
      el.addEventListener('keyup', saveSelection);
      return () => {
        el.removeEventListener('mousedown', saveSelection);
        el.removeEventListener('keyup', saveSelection);
      };
    }
  }, [textareaRef, block]);

  return (
    <div
      ref={toolbarRef}
      style={{
        position: 'absolute',
        top: toolbarPos.top,
        left: toolbarPos.left,
        minWidth: toolbarPos.width,
        background: '#fff',
        border: '1px solid #eee',
        borderRadius: 6,
        boxShadow: '0 2px 8px #0001',
        padding: 8,
        zIndex: 10,
        display: 'flex',
        alignItems: 'center',
        gap: 4,
      }}
    >
      {/* Font family */}
      <Select
        value={block.fontFamily || FONT_FAMILIES[0].value}
        onChange={v => onChange({ ...block, fontFamily: v })}
        style={{ width: 100 }}
        options={FONT_FAMILIES}
        size="small"
      />
      {/* Font size */}
      <Select
        value={block.fontSize || 16}
        onChange={v => onChange({ ...block, fontSize: v })}
        style={{ width: 70 }}
        options={FONT_SIZES.map(size => ({ value: size, label: size + 'px' }))}
        size="small"
      />
      {/* Bold, Italic, Underline */}
      <Button icon={<BoldOutlined />} type={block.bold ? 'primary' : 'default'} size="small" onClick={() => onChange({ ...block, bold: !block.bold })} />
      <Button icon={<ItalicOutlined />} type={block.italic ? 'primary' : 'default'} size="small" onClick={() => onChange({ ...block, italic: !block.italic })} />
      <Button icon={<UnderlineOutlined />} type={block.underline ? 'primary' : 'default'} size="small" onClick={() => onChange({ ...block, underline: !block.underline })} />
      {/* Text color */}
      <Button
        icon={<FontColorsOutlined />}
        size="small"
        style={{ padding: 0, width: 32, position: 'relative' }}
        onMouseDown={e => e.stopPropagation()}
        onClick={e => e.stopPropagation()}
      >
        <input
          type="color"
          value={block.color}
          onChange={e => {
            onChange({ ...block, color: e.target.value });
            if (textareaRef?.current) {
              const el = textareaRef.current.resizableTextArea?.textArea || textareaRef.current.input;
              el.focus();
              const { start, end } = selectionRef.current;
              if (start !== null && end !== null) {
                el.setSelectionRange(start, end);
              }
            }
          }}
          style={{ opacity: 0, width: 32, height: 24, position: 'absolute', left: 0, top: 0, cursor: 'pointer' }}
          onMouseDown={e => e.stopPropagation()}
          onClick={e => e.stopPropagation()}
        />
      </Button>
      {/* Alignment */}
      <Button icon={<AlignLeftOutlined />} type={block.align === 'left' ? 'primary' : 'default'} size="small" onClick={() => onChange({ ...block, align: 'left' })} />
      <Button icon={<AlignCenterOutlined />} type={block.align === 'center' ? 'primary' : 'default'} size="small" onClick={() => onChange({ ...block, align: 'center' })} />
      <Button icon={<AlignRightOutlined />} type={block.align === 'right' ? 'primary' : 'default'} size="small" onClick={() => onChange({ ...block, align: 'right' })} />
      {/* Bullet/numbered list, link */}
      <Button icon={<UnorderedListOutlined />} size="small" onClick={() => onChange({ ...block, content: block.content + '\n• ' })} />
      <Button icon={<OrderedListOutlined />} size="small" onClick={() => onChange({ ...block, content: block.content + '\n1. ' })} />
      <Button icon={<LinkOutlined />} size="small" onClick={() => onChange({ ...block, content: block.content + ' [link](url)' })} />
      {/* Actions: Duplicate, Delete, Drag */}
      <Button icon={<CopyOutlined />} size="small" onClick={onDuplicate} />
      <Button icon={<DeleteOutlined />} size="small" danger onClick={onDelete} />
      <span style={{ cursor: 'grab', padding: 4, userSelect: 'none' }} title="Drag to reorder"><DragOutlined /></span>
    </div>
  );
}

// Floating toolbar for image blocks
function ImageBlockToolbar({ block, onChange, onDelete, onDuplicate, anchorRef, containerRef }) {
  const [toolbarPos, setToolbarPos] = useState({ top: 0, left: 0, width: 0 });
  const fileInputRef = useRef();
  useEffect(() => {
    if (anchorRef.current && containerRef?.current) {
      const blockRect = anchorRef.current.getBoundingClientRect();
      const containerRect = containerRef.current.getBoundingClientRect();
      setToolbarPos({
        top: blockRect.bottom - containerRect.top + 4,
        left: blockRect.left - containerRect.left,
        width: blockRect.width,
      });
    }
  }, [anchorRef, containerRef, block]);
  return (
    <div
      style={{
        position: 'absolute',
        top: toolbarPos.top,
        left: toolbarPos.left,
        minWidth: toolbarPos.width,
        background: '#fff',
        border: '1px solid #eee',
        borderRadius: 6,
        boxShadow: '0 2px 8px #0001',
        padding: 8,
        zIndex: 10,
        display: 'flex',
        alignItems: 'center',
        gap: 4,
      }}
    >
      {/* Select image */}
      <Button icon={<PictureOutlined />} size="small" onClick={() => fileInputRef.current?.click()} />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={e => {
          const file = e.target.files[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = ev => {
              onChange({ ...block, src: ev.target.result });
            };
            reader.readAsDataURL(file);
          }
        }}
      />
      {/* Width */}
      <ColumnWidthOutlined />
      <Input
        type="number"
        min={50}
        max={600}
        value={block.width}
        onChange={e => onChange({ ...block, width: Number(e.target.value) })}
        size="small"
        style={{ width: 60 }}
      />
      {/* Border color */}
      <BorderOutlined />
      <Button
        icon={<BgColorsOutlined />}
        size="small"
        style={{ padding: 0, width: 32, position: 'relative' }}
      >
        <input
          type="color"
          value={block.borderColor || '#000000'}
          onChange={e => onChange({ ...block, borderColor: e.target.value })}
          style={{ opacity: 0, width: 32, height: 24, position: 'absolute', left: 0, top: 0, cursor: 'pointer' }}
        />
      </Button>
      {/* Border width */}
      <MinusOutlined />
      <Input
        type="number"
        min={0}
        max={20}
        value={block.borderWidth || 0}
        onChange={e => onChange({ ...block, borderWidth: Number(e.target.value) })}
        size="small"
        style={{ width: 40 }}
      />
      {/* Actions */}
      <Button icon={<CopyOutlined />} size="small" onClick={onDuplicate} />
      <Button icon={<DeleteOutlined />} size="small" danger onClick={onDelete} />
    </div>
  );
}

// Floating toolbar for divider blocks
function DividerBlockToolbar({ block, onChange, onDelete, onDuplicate, anchorRef, containerRef }) {
  const [toolbarPos, setToolbarPos] = useState({ top: 0, left: 0, width: 0 });
  useEffect(() => {
    if (anchorRef.current && containerRef?.current) {
      const blockRect = anchorRef.current.getBoundingClientRect();
      const containerRect = containerRef.current.getBoundingClientRect();
      let top = blockRect.top - containerRect.top - 48;
      if (top < 8) top = 8; // Clamp to minimum 8px from top
      setToolbarPos({
        top,
        left: blockRect.left - containerRect.left,
        width: blockRect.width,
      });
    }
  }, [anchorRef, containerRef, block]);
  return (
    <div
      style={{
        position: 'absolute',
        top: toolbarPos.top,
        left: toolbarPos.left,
        minWidth: toolbarPos.width,
        background: '#fff',
        border: '1px solid #eee',
        borderRadius: 6,
        boxShadow: '0 2px 8px #0001',
        padding: 8,
        zIndex: 10,
        display: 'flex',
        alignItems: 'center',
        gap: 4,
      }}
    >
      {/* Line width */}
      <MinusOutlined />
      <Input
        type="number"
        min={1}
        max={10}
        value={block.lineWidth || 1}
        onChange={e => onChange({ ...block, lineWidth: Number(e.target.value) })}
        size="small"
        style={{ width: 40 }}
      />
      {/* Line color */}
      <BorderOutlined />
      <Button
        icon={<BgColorsOutlined />}
        size="small"
        style={{ padding: 0, width: 32, position: 'relative' }}
      >
        <input
          type="color"
          value={block.lineColor || '#000000'}
          onChange={e => onChange({ ...block, lineColor: e.target.value })}
          style={{ opacity: 0, width: 32, height: 24, position: 'absolute', left: 0, top: 0, cursor: 'pointer' }}
        />
      </Button>
      {/* Actions */}
      <Button icon={<CopyOutlined />} size="small" onClick={onDuplicate} />
      <Button icon={<DeleteOutlined />} size="small" danger onClick={onDelete} />
    </div>
  );
}

// Floating toolbar for button blocks
function ButtonBlockToolbar({ block, onChange, onDelete, onDuplicate, anchorRef, containerRef }) {
  const [toolbarPos, setToolbarPos] = useState({ top: 0, left: 0, width: 0 });
  useEffect(() => {
    if (anchorRef.current && containerRef?.current) {
      const blockRect = anchorRef.current.getBoundingClientRect();
      const containerRect = containerRef.current.getBoundingClientRect();
      setToolbarPos({
        top: blockRect.bottom - containerRect.top + 4,
        left: blockRect.left - containerRect.left,
        width: blockRect.width,
      });
    }
  }, [anchorRef, containerRef, block]);
  return (
    <div
      style={{
        position: 'absolute',
        top: toolbarPos.top,
        left: toolbarPos.left,
        minWidth: toolbarPos.width,
        background: '#fff',
        border: '1px solid #eee',
        borderRadius: 6,
        boxShadow: '0 2px 8px #0001',
        padding: 8,
        zIndex: 10,
        display: 'flex',
        alignItems: 'center',
        gap: 4,
      }}
    >
      {/* Font family */}
      <Select
        value={block.fontFamily || FONT_FAMILIES[0].value}
        onChange={v => onChange({ ...block, fontFamily: v })}
        style={{ width: 100 }}
        options={FONT_FAMILIES}
        size="small"
      />
      {/* Font size */}
      <Select
        value={block.fontSize || 16}
        onChange={v => onChange({ ...block, fontSize: v })}
        style={{ width: 70 }}
        options={FONT_SIZES.map(size => ({ value: size, label: size + 'px' }))}
        size="small"
      />
      {/* Bold, Italic, Underline */}
      <Button icon={<BoldOutlined />} type={block.bold ? 'primary' : 'default'} size="small" onClick={() => onChange({ ...block, bold: !block.bold })} />
      <Button icon={<ItalicOutlined />} type={block.italic ? 'primary' : 'default'} size="small" onClick={() => onChange({ ...block, italic: !block.italic })} />
      <Button icon={<UnderlineOutlined />} type={block.underline ? 'primary' : 'default'} size="small" onClick={() => onChange({ ...block, underline: !block.underline })} />
      {/* Text color */}
      <Button icon={<FontColorsOutlined />} size="small" style={{ padding: 0, width: 32, position: 'relative' }}>
        <input
          type="color"
          value={block.textColor || '#000000'}
          onChange={e => onChange({ ...block, textColor: e.target.value })}
          style={{ opacity: 0, width: 32, height: 24, position: 'absolute', left: 0, top: 0, cursor: 'pointer' }}
        />
      </Button>
      {/* Alignment */}
      <Button icon={<AlignLeftOutlined />} type={block.align === 'left' ? 'primary' : 'default'} size="small" onClick={() => onChange({ ...block, align: 'left' })} />
      <Button icon={<AlignCenterOutlined />} type={block.align === 'center' ? 'primary' : 'default'} size="small" onClick={() => onChange({ ...block, align: 'center' })} />
      <Button icon={<AlignRightOutlined />} type={block.align === 'right' ? 'primary' : 'default'} size="small" onClick={() => onChange({ ...block, align: 'right' })} />
      {/* Button color */}
      <Button icon={<BgColorsOutlined />} size="small" style={{ padding: 0, width: 32, position: 'relative' }}>
        <input
          type="color"
          value={block.color || '#1677ff'}
          onChange={e => onChange({ ...block, color: e.target.value })}
          style={{ opacity: 0, width: 32, height: 24, position: 'absolute', left: 0, top: 0, cursor: 'pointer' }}
        />
      </Button>
      {/* Button alignment */}
      <Button icon={<AlignLeftOutlined />} type={block.buttonAlign === 'left' ? 'primary' : 'default'} size="small" onClick={() => onChange({ ...block, buttonAlign: 'left' })} />
      <Button icon={<AlignCenterOutlined />} type={block.buttonAlign === 'center' ? 'primary' : 'default'} size="small" onClick={() => onChange({ ...block, buttonAlign: 'center' })} />
      <Button icon={<AlignRightOutlined />} type={block.buttonAlign === 'right' ? 'primary' : 'default'} size="small" onClick={() => onChange({ ...block, buttonAlign: 'right' })} />
      {/* Actions */}
      <Button icon={<CopyOutlined />} size="small" onClick={onDuplicate} />
      <Button icon={<DeleteOutlined />} size="small" danger onClick={onDelete} />
    </div>
  );
}

function SortableBlock({ id, block, onEdit, onDelete, onDuplicate, listeners, attributes, isDragging, mergeTagDrag, onMergeTagDrop, selected, onSelect, textareaRefs, onFocus, onBlur, canvasRef }) {
  const textareaRef = useRef();
  const blockRef = useRef();
  const [dragOver, setDragOver] = useState(false);

  // Add global click-away logic
  useEffect(() => {
    if (!selected) return;
    function handleClickOutside(event) {
      if (blockRef.current && !blockRef.current.contains(event.target)) {
        onSelect(null);
      }
    }
    function handleEscKey(event) {
      if (event.key === 'Escape') {
        onSelect(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscKey);
    };
  }, [selected, onSelect]);

  const style = {
    padding: 12,
    marginBottom: 8,
    background: dragOver ? '#fffbe6' : isDragging ? '#e6f7ff' : selected ? '#e6f4ff' : '#fff',
    border: selected ? '2px solid #1677ff' : '1px solid #d9d9d9',
    borderRadius: 4,
    cursor: 'grab',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    boxShadow: selected ? '0 0 0 2px #bae0ff' : undefined,
  };
  return (
    <div ref={blockRef} style={style} onClick={() => onSelect(id)}>
      <div style={{ flex: 1 }}>
        {block.type === 'text' && (
          <Input.TextArea
            ref={(el) => {
              textareaRef.current = el;
              textareaRefs[id] = el;
            }}
            value={block.content}
            onChange={e => onEdit(id, { ...block, content: e.target.value })}
            autoSize
            onFocus={() => onFocus(id)}
            onBlur={() => onBlur(id)}
            onDragOver={e => {
              if (mergeTagDrag) {
                e.preventDefault();
                setDragOver(true);
              }
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => {
              e.preventDefault();
              setDragOver(false);
              // Use dataTransfer for merge tag
              const tag = e.dataTransfer.getData('text/merge-tag');
              if (tag && textareaRef.current) {
                const textarea = textareaRef.current.resizableTextArea?.textArea || textareaRef.current.input;
                const start = textarea.selectionStart;
                const end = textarea.selectionEnd;
                const before = block.content.slice(0, start);
                const after = block.content.slice(end);
                const newContent = before + tag + after;
                onEdit(id, { ...block, content: newContent });
                setTimeout(() => {
                  textarea.focus();
                  textarea.selectionStart = textarea.selectionEnd = start + tag.length;
                }, 0);
                if (onMergeTagDrop) onMergeTagDrop();
              }
            }}
            placeholder="Type your text or drop a merge tag here"
            style={{
              fontSize: block.fontSize,
              color: block.color,
              textAlign: block.align,
              background: dragOver ? '#fffbe6' : undefined,
              fontFamily: block.fontFamily,
              fontWeight: block.bold ? 'bold' : 'normal',
              fontStyle: block.italic ? 'italic' : 'normal',
              textDecoration: block.underline ? 'underline' : 'none',
            }}
          />
        )}
        {/* Highlight merge tags in a preview below the textarea when dragging */}
        {block.type === 'text' && mergeTagDrag && (
          <div style={{
            marginTop: 4,
            fontSize: block.fontSize,
            color: block.color,
            textAlign: block.align,
            fontFamily: block.fontFamily,
            fontWeight: block.bold ? 'bold' : 'normal',
            fontStyle: block.italic ? 'italic' : 'normal',
            textDecoration: block.underline ? 'underline' : 'none',
          }}>
            {highlightMergeTags(block.content, true)}
          </div>
        )}
        {block.type === 'button' && (
          <Space>
            <Input
              placeholder="Button Label"
              value={block.label}
              onChange={e => onEdit(id, { ...block, label: e.target.value })}
              style={{
                width: 120,
                fontFamily: block.fontFamily,
                fontSize: block.fontSize,
                fontWeight: block.bold ? 'bold' : 'normal',
                fontStyle: block.italic ? 'italic' : 'normal',
                textDecoration: block.underline ? 'underline' : 'none',
                color: block.textColor,
              }}
            />
            <Input
              placeholder="URL"
              value={block.url}
              onChange={e => onEdit(id, { ...block, url: e.target.value })}
              style={{ width: 180 }}
            />
          </Space>
        )}
        {block.type === 'divider' && <hr style={{ margin: '8px 0', border: 0, borderTop: `${block.lineWidth || 1}px solid ${block.lineColor || '#eee'}` }} />}
        {block.type === 'table' && (
          <TableBlock
            block={block}
            onEdit={b => onEdit(id, b)}
            selected={selected}
            onDuplicate={e => { e?.stopPropagation?.(); onDuplicate(id); }}
            onDelete={e => { e?.stopPropagation?.(); onDelete(id); }}
            anchorRef={blockRef}
            containerRef={canvasRef}
          />
        )}
        {block.type === 'image' && (
          <div style={{
            position: 'relative',
            display: 'inline-block',
            border: block.src ? '2px solid #52c41a' : '2px dashed #d9d9d9',
            borderRadius: 4,
            padding: 4,
            background: '#fafafa',
            minWidth: 120,
            minHeight: 40,
            textAlign: 'center',
          }}>
            {block.src ? (
              <>
                <img src={block.src} alt={block.alt || ''} style={{ maxWidth: 180, maxHeight: 80, borderRadius: 4 }} />
                {/* Checkmark overlay */}
                <span style={{
                  position: 'absolute',
                  top: 4,
                  right: 4,
                  background: '#52c41a',
                  color: '#fff',
                  borderRadius: '50%',
                  width: 20,
                  height: 20,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 14,
                  boxShadow: '0 1px 4px #0002',
                }}>✔</span>
              </>
            ) : (
              <span style={{ color: '#bbb', fontSize: 12 }}>No image selected</span>
            )}
          </div>
        )}
      </div>
      {/* Floating toolbars for each block type */}
      {block.type === 'text' && selected && (
        <TextBlockToolbar
          block={block}
          onChange={b => onEdit(id, b)}
          onDelete={e => { e?.stopPropagation?.(); onDelete(id); }}
          onDuplicate={e => { e?.stopPropagation?.(); onDuplicate(id); }}
          onDrag={() => {}}
          anchorRef={blockRef}
          containerRef={canvasRef}
          textareaRef={textareaRef}
        />
      )}
      {block.type === 'image' && selected && (
        <ImageBlockToolbar
          block={block}
          onChange={b => onEdit(id, b)}
          onDelete={e => { e?.stopPropagation?.(); onDelete(id); }}
          onDuplicate={e => { e?.stopPropagation?.(); onDuplicate(id); }}
          anchorRef={blockRef}
          containerRef={canvasRef}
        />
      )}
      {block.type === 'divider' && selected && (
        <DividerBlockToolbar
          block={block}
          onChange={b => onEdit(id, b)}
          onDelete={e => { e?.stopPropagation?.(); onDelete(id); }}
          onDuplicate={e => { e?.stopPropagation?.(); onDuplicate(id); }}
          anchorRef={blockRef}
          containerRef={canvasRef}
        />
      )}
      {block.type === 'button' && selected && (
        <ButtonBlockToolbar
          block={block}
          onChange={b => onEdit(id, b)}
          onDelete={e => { e?.stopPropagation?.(); onDelete(id); }}
          onDuplicate={e => { e?.stopPropagation?.(); onDuplicate(id); }}
          anchorRef={blockRef}
          containerRef={canvasRef}
        />
      )}
      {/* For non-text blocks, keep old actions for now */}
      {block.type !== 'text' && block.type !== 'image' && block.type !== 'divider' && block.type !== 'button' && block.type !== 'table' && (
        <Space>
          <span {...attributes} {...listeners} style={{ cursor: 'grab', padding: 4, userSelect: 'none' }} title="Drag to reorder">⠿</span>
          <Button size="small" onClick={e => { e.stopPropagation(); onDuplicate(id); }}>Duplicate</Button>
          <Button danger size="small" onClick={e => { e.stopPropagation(); onDelete(id); }} style={{ marginLeft: 8 }}>Delete</Button>
        </Space>
      )}
    </div>
  );
}

function DraggableBlock(props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: props.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 2 : 1,
  };
  return (
    <div ref={setNodeRef} style={style}>
      <SortableBlock {...props} listeners={listeners} attributes={attributes} isDragging={isDragging} mergeTagDrag={props.mergeTagDrag} />
    </div>
  );
}

function FontPalette({ block, onChange, type }) {
  if (!block) return null;
  return (
    <Row gutter={8} align="middle" style={{ marginBottom: 8 }}>
      <Col span={10}>
        <label>Font</label>
        <Select
          value={block.fontFamily || FONT_FAMILIES[0].value}
          onChange={v => onChange({ ...block, fontFamily: v })}
          style={{ width: '100%' }}
          options={FONT_FAMILIES}
        />
      </Col>
      <Col span={6}>
        <label>Size</label>
        <Select
          value={block.fontSize || 16}
          onChange={v => onChange({ ...block, fontSize: v })}
          style={{ width: '100%' }}
          options={FONT_SIZES.map(size => ({ value: size, label: size + 'px' }))}
        />
      </Col>
      <Col span={8}>
        <label>Style</label>
        <Space>
          <Button
            type={block.bold ? 'primary' : 'default'}
            onClick={() => onChange({ ...block, bold: !block.bold })}
            size="small"
          >
            <b>B</b>
          </Button>
          <Button
            type={block.italic ? 'primary' : 'default'}
            onClick={() => onChange({ ...block, italic: !block.italic })}
            size="small"
          >
            <i>I</i>
          </Button>
          <Button
            type={block.underline ? 'primary' : 'default'}
            onClick={() => onChange({ ...block, underline: !block.underline })}
            size="small"
          >
            <u>U</u>
          </Button>
        </Space>
      </Col>
    </Row>
  );
}

function BlockStyleControls({ block, onChange }) {
  const [showFileInput, setShowFileInput] = useState(false);
  const fileInputRef = useRef();
  if (!block) return null;
  if (block.type === 'text') {
    return (
      <Card size="small" title="Text Style" style={{ marginBottom: 16 }}>
        <FontPalette block={block} onChange={onChange} type="text" />
        <Row gutter={8} align="middle" style={{ marginBottom: 8 }}>
          <Col span={12}>
            <label>Text Color</label>
            <Input
              type="color"
              value={block.color}
              onChange={e => onChange({ ...block, color: e.target.value })}
              style={{ width: '100%' }}
            />
          </Col>
        </Row>
        <Row gutter={8} align="middle">
          <Col span={24}>
            <label>Alignment</label>
            <Select
              value={block.align}
              onChange={v => onChange({ ...block, align: v })}
              style={{ width: '100%' }}
              options={ALIGNMENTS}
            />
          </Col>
        </Row>
      </Card>
    );
  }
  if (block.type === 'button') {
    return (
      <Card size="small" title="Button Style" style={{ marginBottom: 16 }}>
        <FontPalette block={block} onChange={onChange} type="button" />
        <Row gutter={8} align="middle">
          <Col span={12}>
            <label>Button Color</label>
            <Input
              type="color"
              value={block.color}
              onChange={e => onChange({ ...block, color: e.target.value })}
              style={{ width: '100%' }}
            />
          </Col>
          <Col span={12}>
            <label>Text Color</label>
            <Input
              type="color"
              value={block.textColor}
              onChange={e => onChange({ ...block, textColor: e.target.value })}
              style={{ width: '100%' }}
            />
          </Col>
        </Row>
        <Row gutter={8} align="middle" style={{ marginTop: 8 }}>
          <Col span={24}>
            <label>Border Radius</label>
            <Slider
              min={0}
              max={24}
              value={block.borderRadius}
              onChange={v => onChange({ ...block, borderRadius: v })}
            />
          </Col>
        </Row>
      </Card>
    );
  }
  if (block.type === 'image') {
    return (
      <Card size="small" title="Image Style" style={{ marginBottom: 16 }}>
        <Row gutter={8} align="middle">
          <Col span={24}>
            <label>Width</label>
            <Slider
              min={50}
              max={600}
              value={block.width}
              onChange={v => onChange({ ...block, width: v })}
            />
          </Col>
        </Row>
        <Row gutter={8} align="middle" style={{ marginTop: 8 }}>
          <Col span={24}>
            <Button
              onClick={() => {
                setShowFileInput(true);
                setTimeout(() => fileInputRef.current?.click(), 100);
              }}
              style={{ width: '100%' }}
            >
              Select Image from Computer
            </Button>
            {showFileInput && (
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={e => {
                  const file = e.target.files[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = ev => {
                      onChange({ ...block, src: ev.target.result });
                    };
                    reader.readAsDataURL(file);
                  }
                  setShowFileInput(false);
                }}
                onBlur={() => setShowFileInput(false)}
              />
            )}
          </Col>
        </Row>
      </Card>
    );
  }
  if (block.type === 'divider') {
    return (
      <Card size="small" title="Divider Style" style={{ marginBottom: 16 }}>
        <Row gutter={8} align="middle" style={{ marginBottom: 8 }}>
          <Col span={12}>
            <label>Line Color</label>
            <Input
              type="color"
              value={block.lineColor || '#eee'}
              onChange={e => onChange({ ...block, lineColor: e.target.value })}
              style={{ width: '100%' }}
            />
          </Col>
          <Col span={12}>
            <label>Line Width</label>
            <Input
              type="number"
              min={1}
              max={10}
              value={block.lineWidth || 1}
              onChange={e => onChange({ ...block, lineWidth: Number(e.target.value) })}
              style={{ width: '100%' }}
            />
          </Col>
        </Row>
      </Card>
    );
  }
  return null;
}

function EmailPreview({ blocks }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #eee', borderRadius: 6, padding: 24, minHeight: 300, maxWidth: 400, margin: '0 auto' }}>
      {blocks.length === 0 && <div style={{ color: '#bbb', textAlign: 'center' }}>Nothing to preview</div>}
      {blocks.map((block, idx) => {
        switch (block.type) {
          case 'text':
            return <div key={idx} style={{
              margin: '12px 0',
              fontSize: block.fontSize,
              color: block.color,
              textAlign: block.align,
              fontFamily: block.fontFamily,
              fontWeight: block.bold ? 'bold' : 'normal',
              fontStyle: block.italic ? 'italic' : 'normal',
              textDecoration: block.underline ? 'underline' : 'none',
            }}>{block.content}</div>;
          case 'image':
            return block.src ? <img key={idx} src={block.src} alt={block.alt || ''} style={{ maxWidth: '100%', margin: '12px 0', width: block.width }} /> : null;
          case 'button':
            return (
              <div key={idx} style={{ margin: '16px 0' }}>
                <a
                  href={block.url}
                  style={{
                    background: block.color,
                    color: block.textColor,
                    padding: '8px 20px',
                    borderRadius: block.borderRadius,
                    textDecoration: 'none',
                    fontWeight: block.bold ? 'bold' : 500,
                    fontFamily: block.fontFamily,
                    fontSize: block.fontSize,
                    fontStyle: block.italic ? 'italic' : 'normal',
                    textDecorationLine: block.underline ? 'underline' : 'none',
                  }}
                >
                  {block.label}
                </a>
              </div>
            );
          case 'divider':
            return <hr key={idx} style={{ margin: '18px 0', border: 0, borderTop: `${block.lineWidth || 1}px solid ${block.lineColor || '#eee'}` }} />;
          case 'table':
            const colWidths = block.columnWidths || Array((block.cells?.[0]?.length || 0)).fill(120);
            const rowHeights = block.rowHeights || Array((block.cells?.length || 0)).fill(40);
            return (
              <div key={idx} style={{ margin: '12px 0', overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                  <thead>
                    <tr>
                      {block.cells?.[0]?.map((cell, colIdx) => (
                        cell && !cell.hidden ? (
                          <th
                            key={colIdx}
                            style={{
                              border: block.showBorders !== false ? '1px solid #d9d9d9' : 'none',
                              padding: '8px 12px',
                              background: '#fafafa',
                              fontWeight: 600,
                              width: colWidths[colIdx],
                              minWidth: 40,
                            }}
                          >
                            {String.fromCharCode(65 + colIdx)}
                          </th>
                        ) : null
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.cells?.map((row, rowIdx) => (
                      <tr key={rowIdx}>
                        {row.map((cell, colIdx) => (
                          cell && !cell.hidden ? (
                            <td
                              key={colIdx}
                              colSpan={cell.colSpan || 1}
                              rowSpan={cell.rowSpan || 1}
                              style={{
                                border: block.showBorders !== false ? '1px solid #d9d9d9' : 'none',
                                padding: '8px 12px',
                                background: cell.background,
                                fontWeight: cell.bold ? 'bold' : 'normal',
                                fontStyle: cell.italic ? 'italic' : 'normal',
                                textDecoration: cell.underline ? 'underline' : 'none',
                                fontFamily: cell.fontFamily,
                                fontSize: cell.fontSize,
                                color: cell.color,
                                textAlign: cell.align,
                                minWidth: 40,
                                width: colWidths[colIdx],
                                height: rowHeights[rowIdx],
                                minHeight: 20,
                              }}
                            >
                              <div style={{ fontFamily: cell.fontFamily, fontSize: cell.fontSize, color: cell.color, fontWeight: cell.bold ? 'bold' : 'normal', fontStyle: cell.italic ? 'italic' : 'normal', textDecoration: cell.underline ? 'underline' : 'none' }}>
                                {cell.content}
                                {cell.image && (
                                  <img
                                    src={cell.image}
                                    alt=""
                                    style={{ maxWidth: '100%', maxHeight: '60px', display: 'block', margin: '4px 0' }}
                                  />
                                )}
                                {cell.link && (
                                  <a
                                    href={cell.link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{ color: 'inherit', textDecoration: 'underline' }}
                                  >
                                    🔗
                                  </a>
                                )}
                              </div>
                            </td>
                          ) : null
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}

// Add MergeTagPanel component
function MergeTagPanel({ tags, onDragStart, onDragEnd }) {
  const [search, setSearch] = useState('');
  const filtered = tags.filter(tag => tag.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <div style={{ width: 180, marginBottom: 16 }}>
      <h4>Merge Tags</h4>
      <Input
        placeholder="Search tags..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        style={{ marginBottom: 8 }}
      />
      <div style={{ maxHeight: 180, overflowY: 'auto' }}>
        {filtered.slice(0, 4).map(tag => (
          <Button
            key={tag.value}
            style={{ width: '100%', marginBottom: 8, background: '#f6ffed', color: '#389e0d', borderColor: '#b7eb8f' }}
            draggable
            onDragStart={e => {
              if (onDragStart) onDragStart(tag);
              if (e.dataTransfer) e.dataTransfer.setData('text/merge-tag', tag.value);
            }}
            onDragEnd={onDragEnd}
          >
            {tag.name}
          </Button>
        ))}
        {filtered.length === 0 && <div style={{ color: '#bbb', fontSize: 12 }}>No tags found</div>}
      </div>
    </div>
  );
}

// Table Creation Modal Component
function TableCreationModal({ visible, onCancel, onConfirm }) {
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(3);
  const [previewData, setPreviewData] = useState([]);

  // Generate preview data when rows/cols change
  useEffect(() => {
    const data = Array.from({ length: rows }, (_, rowIdx) =>
      Array.from({ length: cols }, (_, colIdx) => ({
        content: `Cell ${rowIdx + 1}-${colIdx + 1}`,
        fontFamily: FONT_FAMILIES[0].value,
        fontSize: 14,
        color: '#000000',
        align: 'left',
        bold: false,
        italic: false,
        underline: false,
        bullets: false,
        numbering: false,
        image: null,
        link: null,
        background: '#ffffff',
        isHeader: false
      }))
    );
    setPreviewData(data);
  }, [rows, cols]);

  const handleConfirm = () => {
    onConfirm({ rows, cols, previewData });
  };

  return (
    <Modal
      title="Create Table"
      open={visible}
      onCancel={onCancel}
      onOk={handleConfirm}
      width={600}
      okText="Create Table"
      cancelText="Cancel"
    >
      <div style={{ padding: '20px 0' }}>
        {/* Row and Column Selection */}
        <Row gutter={16} style={{ marginBottom: 24 }}>
          <Col span={12}>
            <div style={{ marginBottom: 8 }}>
              <strong>Number of Rows:</strong>
            </div>
            <Slider
              min={1}
              max={10}
              value={rows}
              onChange={setRows}
              marks={{
                1: '1',
                3: '3',
                5: '5',
                7: '7',
                10: '10'
              }}
            />
            <div style={{ textAlign: 'center', marginTop: 8 }}>
              <strong>{rows} rows</strong>
            </div>
          </Col>
          <Col span={12}>
            <div style={{ marginBottom: 8 }}>
              <strong>Number of Columns:</strong>
            </div>
            <Slider
              min={1}
              max={8}
              value={cols}
              onChange={setCols}
              marks={{
                1: '1',
                2: '2',
                4: '4',
                6: '6',
                8: '8'
              }}
            />
            <div style={{ textAlign: 'center', marginTop: 8 }}>
              <strong>{cols} columns</strong>
            </div>
          </Col>
        </Row>

        {/* Table Preview */}
        <div style={{ marginBottom: 16 }}>
          <strong>Preview:</strong>
        </div>
        <div style={{ 
          border: '1px solid #d9d9d9', 
          borderRadius: 4, 
          overflow: 'hidden',
          maxWidth: '100%',
          overflowX: 'auto'
        }}>
          <table style={{ 
            width: '100%', 
            borderCollapse: 'collapse',
            tableLayout: 'fixed'
          }}>
            <tbody>
              {previewData.map((row, rowIdx) => (
                <tr key={rowIdx}>
                  {row.map((cell, colIdx) => (
                    <td
                      key={colIdx}
                      style={{
                        border: '1px solid #d9d9d9',
                        padding: '8px 12px',
                        textAlign: 'center',
                        fontSize: '12px',
                        background: '#ffffff',
                        fontWeight: 'normal',
                        minWidth: '60px',
                        maxWidth: `${100 / cols}%`
                      }}
                    >
                      {cell.content}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Quick Presets */}
        <div style={{ marginTop: 16 }}>
          <strong>Quick Presets:</strong>
          <div style={{ marginTop: 8 }}>
            <Space>
              <Button size="small" onClick={() => { setRows(2); setCols(2); }}>
                2x2
              </Button>
              <Button size="small" onClick={() => { setRows(3); setCols(3); }}>
                3x3
              </Button>
              <Button size="small" onClick={() => { setRows(4); setCols(4); }}>
                4x4
              </Button>
              <Button size="small" onClick={() => { setRows(2); setCols(4); }}>
                2x4
              </Button>
              <Button size="small" onClick={() => { setRows(4); setCols(2); }}>
                4x2
              </Button>
            </Space>
          </div>
        </div>
      </div>
    </Modal>
  );
}

// At the top of TableCellToolbar or file, define:
const FORMATTING_PROPS = [
  'fontFamily', 'fontSize', 'color', 'background', 'bold', 'italic', 'underline', 'align', 'bullets', 'numbering', 'isHeader'
];

// In handleRowFormat:
const handleRowFormat = () => {
  if (selectedCell && cell) {
    const [rowIdx] = selectedCell;
    const formatting = {};
    FORMATTING_PROPS.forEach(prop => { formatting[prop] = cell[prop]; });
    const newCells = block.cells.map((row, r) =>
      r === rowIdx
        ? row.map(c => ({ ...c, ...formatting }))
        : row
    );
    onEdit({ ...block, cells: newCells });
  }
};

// In handleColumnFormat:
const handleColumnFormat = () => {
  if (selectedCell && cell) {
    const [, colIdx] = selectedCell;
    const formatting = {};
    FORMATTING_PROPS.forEach(prop => { formatting[prop] = cell[prop]; });
    const newCells = block.cells.map(row =>
      row.map((c, cIdx) =>
        cIdx === colIdx
          ? { ...c, ...formatting }
          : c
      )
    );
    onEdit({ ...block, cells: newCells });
  }
};

// Table Cell Formatting Toolbar
function TableCellToolbar({ 
  cell, 
  onCellChange, 
  onRowChange, 
  onColumnChange, 
  selectedCell, 
  selectedCells = [], 
  block, 
  onEdit,
  anchorRef, 
  containerRef 
}) {
  const [toolbarPos, setToolbarPos] = useState({ top: 0, left: 0, width: 0 });
  const [showImageInput, setShowImageInput] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const fileInputRef = useRef();

  useEffect(() => {
    if (anchorRef.current && containerRef?.current && selectedCell) {
      const blockRect = anchorRef.current.getBoundingClientRect();
      const containerRect = containerRef.current.getBoundingClientRect();
      setToolbarPos({
        top: blockRect.bottom - containerRect.top + 4,
        left: blockRect.left - containerRect.left,
        width: blockRect.width,
      });
    }
  }, [anchorRef, containerRef, selectedCell]);

  const handleCellFormat = (property, value) => {
    if (selectedCells.length > 0) {
      const newCells = block.cells.map((row, r) =>
        row.map((c, cIdx) =>
          selectedCells.some(([rowIdx, colIdx]) => rowIdx === r && colIdx === cIdx)
            ? { ...c, [property]: value }
            : c
        )
      );
      onEdit({ ...block, cells: newCells });
    } else if (selectedCell) {
      const [rowIdx, colIdx] = selectedCell;
      const newCells = block.cells.map((row, r) =>
        row.map((c, cIdx) =>
          (r === rowIdx && cIdx === colIdx)
            ? { ...c, [property]: value }
            : c
        )
      );
      onEdit({ ...block, cells: newCells });
    }
  };

  const handleRowFormat = () => {
    if (selectedCell && cell) {
      const [rowIdx] = selectedCell;
      const formatting = {};
      FORMATTING_PROPS.forEach(prop => { formatting[prop] = cell[prop]; });
      const newCells = block.cells.map((row, r) =>
        r === rowIdx
          ? row.map(c => ({ ...c, ...formatting }))
          : row
      );
      onEdit({ ...block, cells: newCells });
    }
  };

  const handleColumnFormat = () => {
    if (selectedCell && cell) {
      const [, colIdx] = selectedCell;
      const formatting = {};
      FORMATTING_PROPS.forEach(prop => { formatting[prop] = cell[prop]; });
      const newCells = block.cells.map(row =>
        row.map((c, cIdx) =>
          cIdx === colIdx
            ? { ...c, ...formatting }
            : c
        )
      );
      onEdit({ ...block, cells: newCells });
    }
  };

  const handleImageInsert = () => {
    if (imageUrl.trim()) {
      handleCellFormat('image', imageUrl);
      setImageUrl('');
      setShowImageInput(false);
    }
  };

  const handleLinkInsert = () => {
    if (linkUrl.trim()) {
      handleCellFormat('link', linkUrl);
      setLinkUrl('');
      setShowLinkInput(false);
    }
  };

  const handlePictureClick = () => {
    if (fileInputRef.current) fileInputRef.current.click();
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        handleCellFormat('image', ev.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  if (!selectedCell || !cell) return null;

  // In TableCellToolbar:
  // Add after other toolbar controls:
  const isRectangularSelection = () => {
    if (selectedCells.length < 2) return false;
    const rows = selectedCells.map(([r]) => r);
    const cols = selectedCells.map(([, c]) => c);
    const minRow = Math.min(...rows), maxRow = Math.max(...rows);
    const minCol = Math.min(...cols), maxCol = Math.max(...cols);
    return selectedCells.length === (maxRow - minRow + 1) * (maxCol - minCol + 1);
  };
  const canMerge = isRectangularSelection();
  const canSplit = selectedCells.length === 1 && (cell.colSpan > 1 || cell.rowSpan > 1);

  const handleMerge = () => {
    if (!canMerge) return;
    const rows = selectedCells.map(([r]) => r);
    const cols = selectedCells.map(([, c]) => c);
    const minRow = Math.min(...rows), maxRow = Math.max(...rows);
    const minCol = Math.min(...cols), maxCol = Math.max(...cols);
    const newCells = block.cells.map((row, r) =>
      row.map((c, cIdx) => {
        if (r === minRow && cIdx === minCol) {
          return { ...c, colSpan: maxCol - minCol + 1, rowSpan: maxRow - minRow + 1, hidden: false };
        } else if (r >= minRow && r <= maxRow && cIdx >= minCol && cIdx <= maxCol) {
          return { ...c, hidden: !(r === minRow && cIdx === minCol), colSpan: 1, rowSpan: 1 };
        } else {
          return c;
        }
      })
    );
    onEdit({ ...block, cells: newCells });
  };

  const handleSplit = () => {
    if (!canSplit) return;
    const [rowIdx, colIdx] = selectedCell;
    const { colSpan, rowSpan } = cell;
    const newCells = block.cells.map((row, r) =>
      row.map((c, cIdx) => {
        if (r >= rowIdx && r < rowIdx + rowSpan && cIdx >= colIdx && cIdx < colIdx + colSpan) {
          return { ...c, hidden: false, colSpan: 1, rowSpan: 1 };
        } else {
          return c;
        }
      })
    );
    onEdit({ ...block, cells: newCells });
  };

  return (
    <div
      className="table-cell-toolbar"
      style={{
        marginTop: 8,
        width: '100%',
        background: '#fff',
        border: '1px solid #eee',
        borderRadius: 6,
        boxShadow: '0 2px 8px #0001',
        padding: 8,
        zIndex: 10,
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
      }}
    >
      {/* Row 1: Font Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <Select
          value={cell.fontFamily || FONT_FAMILIES[0].value}
          onChange={v => handleCellFormat('fontFamily', v)}
          style={{ width: 100 }}
          options={FONT_FAMILIES}
          size="small"
        />
        <Select
          value={cell.fontSize || 14}
          onChange={v => handleCellFormat('fontSize', v)}
          style={{ width: 70 }}
          options={FONT_SIZES.map(size => ({ value: size, label: size + 'px' }))}
          size="small"
        />
        <Button
          icon={<FontColorsOutlined />}
          size="small"
          style={{ padding: 0, width: 32, position: 'relative' }}
        >
          <input
            type="color"
            value={cell.color || '#000000'}
            onChange={e => handleCellFormat('color', e.target.value)}
            style={{ opacity: 0, width: 32, height: 24, position: 'absolute', left: 0, top: 0, cursor: 'pointer' }}
          />
        </Button>
      </div>

      {/* Row 2: Text Styling */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <Button 
          icon={<BoldOutlined />} 
          type={cell.bold ? 'primary' : 'default'} 
          size="small" 
          onClick={() => handleCellFormat('bold', !cell.bold)} 
        />
        <Button 
          icon={<ItalicOutlined />} 
          type={cell.italic ? 'primary' : 'default'} 
          size="small" 
          onClick={() => handleCellFormat('italic', !cell.italic)} 
        />
        <Button 
          icon={<UnderlineOutlined />} 
          type={cell.underline ? 'primary' : 'default'} 
          size="small" 
          onClick={() => handleCellFormat('underline', !cell.underline)} 
        />
        <Button 
          icon={<UnorderedListOutlined />} 
          type={cell.bullets ? 'primary' : 'default'} 
          size="small" 
          onClick={() => handleCellFormat('bullets', !cell.bullets)} 
        />
        <Button 
          icon={<OrderedListOutlined />} 
          type={cell.numbering ? 'primary' : 'default'} 
          size="small" 
          onClick={() => handleCellFormat('numbering', !cell.numbering)} 
        />
      </div>

      {/* Row 3: Alignment */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <Button 
          icon={<AlignLeftOutlined />} 
          type={cell.align === 'left' ? 'primary' : 'default'} 
          size="small" 
          onClick={() => handleCellFormat('align', 'left')} 
        />
        <Button 
          icon={<AlignCenterOutlined />} 
          type={cell.align === 'center' ? 'primary' : 'default'} 
          size="small" 
          onClick={() => handleCellFormat('align', 'center')} 
        />
        <Button 
          icon={<AlignRightOutlined />} 
          type={cell.align === 'right' ? 'primary' : 'default'} 
          size="small" 
          onClick={() => handleCellFormat('align', 'right')} 
        />
        <Button
          icon={<BgColorsOutlined />}
          size="small"
          style={{ padding: 0, width: 32, position: 'relative' }}
        >
          <input
            type="color"
            value={cell.background || '#ffffff'}
            onChange={e => handleCellFormat('background', e.target.value)}
            style={{ opacity: 0, width: 32, height: 24, position: 'absolute', left: 0, top: 0, cursor: 'pointer' }}
          />
        </Button>
      </div>

      {/* Row 4: Media Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <Button 
          icon={<PictureOutlined />} 
          size="small" 
          onClick={handlePictureClick}
          type={cell.image ? 'primary' : 'default'}
        />
        <input
          type="file"
          accept="image/*"
          ref={fileInputRef}
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
        <Button 
          icon={<LinkOutlined />} 
          size="small" 
          onClick={() => setShowLinkInput(!showLinkInput)}
          type={cell.link ? 'primary' : 'default'}
        />
        <Button 
          icon={<BorderOutlined />} 
          size="small" 
          onClick={() => handleCellFormat('isHeader', !cell.isHeader)}
          type={cell.isHeader ? 'primary' : 'default'}
        />
      </div>

      {/* Image Input */}
      {showImageInput && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <Input
            placeholder="Image URL"
            value={imageUrl}
            onChange={e => setImageUrl(e.target.value)}
            size="small"
            style={{ flex: 1 }}
          />
          <Button size="small" onClick={handleImageInsert}>Add</Button>
          <Button size="small" onClick={() => setShowImageInput(false)}>Cancel</Button>
        </div>
      )}

      {/* Link Input */}
      {showLinkInput && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <Input
            placeholder="Link URL"
            value={linkUrl}
            onChange={e => setLinkUrl(e.target.value)}
            size="small"
            style={{ flex: 1 }}
          />
          <Button size="small" onClick={handleLinkInsert}>Add</Button>
          <Button size="small" onClick={() => setShowLinkInput(false)}>Cancel</Button>
        </div>
      )}

      {/* Bulk Actions */}
      <div style={{ borderTop: '1px solid #eee', paddingTop: 8 }}>
        <div style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>Apply to:</div>
        <div style={{ display: 'flex', gap: 4 }}>
          <Button 
            size="small" 
            onClick={handleRowFormat}
            style={{ fontSize: 10 }}
          >
            Row
          </Button>
          <Button 
            size="small" 
            onClick={handleColumnFormat}
            style={{ fontSize: 10 }}
          >
            Column
          </Button>
        </div>
      </div>
      {canMerge && <Button size="small" onClick={handleMerge}>Merge</Button>}
      {canSplit && <Button size="small" onClick={handleSplit}>Split</Button>}
    </div>
  );
}

// Enhanced Table Block Component
function TableBlock({ block, onEdit, selected, onDelete, onDuplicate, anchorRef, containerRef }) {
  const [selectedCell, setSelectedCell] = useState(null);
  const [editingCell, setEditingCell] = useState(null);
  const [selectedCells, setSelectedCells] = useState([]); // Array of [rowIdx, colIdx]

  // Initialize cells if not present
  const cells = block.cells || Array.from({ length: block.rows }, (_, rowIdx) =>
    Array.from({ length: block.cols }, (_, colIdx) => ({
      content: `Cell ${rowIdx + 1}-${colIdx + 1}`,
      fontFamily: FONT_FAMILIES[0].value,
      fontSize: 14,
      color: '#000000',
      align: 'left',
      bold: false,
      italic: false,
      underline: false,
      bullets: false,
      numbering: false,
      image: null,
      link: null,
      background: '#ffffff',
      isHeader: false,
      colSpan: 1,
      rowSpan: 1,
      hidden: false
    }))
  );

  // Default border setting
  const showBorders = block.showBorders !== undefined ? block.showBorders : true;

  // Helper to check if a cell is selected
  const isCellSelected = (rowIdx, colIdx) => selectedCells.some(([r, c]) => r === rowIdx && c === colIdx);

  // Handle cell click for multi-select
  const handleCellClick = (rowIdx, colIdx, event) => {
    event.stopPropagation();
    if (!selected) return;
    if (event.ctrlKey || event.metaKey) {
      // Toggle selection
      setSelectedCells(prev => {
        const exists = prev.some(([r, c]) => r === rowIdx && c === colIdx);
        return exists ? prev.filter(([r, c]) => !(r === rowIdx && c === colIdx)) : [...prev, [rowIdx, colIdx]];
      });
    } else if (event.shiftKey && selectedCells.length > 0) {
      // Range select
      const [lastRow, lastCol] = selectedCells[selectedCells.length - 1];
      const rowStart = Math.min(lastRow, rowIdx);
      const rowEnd = Math.max(lastRow, rowIdx);
      const colStart = Math.min(lastCol, colIdx);
      const colEnd = Math.max(lastCol, colIdx);
      const range = [];
      for (let r = rowStart; r <= rowEnd; r++) {
        for (let c = colStart; c <= colEnd; c++) {
          range.push([r, c]);
        }
      }
      setSelectedCells(range);
    } else {
      // Single select
      setSelectedCells([[rowIdx, colIdx]]);
    }
  };

  // Handle row select
  const handleRowSelect = (rowIdx, event) => {
    event.stopPropagation();
    if (!selected) return;
    const rowCells = cells[rowIdx].map((_, colIdx) => [rowIdx, colIdx]);
    if (event.ctrlKey || event.metaKey) {
      setSelectedCells(prev => [...prev, ...rowCells.filter(rc => !prev.some(([r, c]) => r === rc[0] && c === rc[1]))]);
    } else {
      setSelectedCells(rowCells);
    }
  };

  // Handle column select
  const handleColSelect = (colIdx, event) => {
    event.stopPropagation();
    if (!selected) return;
    const colCells = cells.map((row, rowIdx) => [rowIdx, colIdx]);
    if (event.ctrlKey || event.metaKey) {
      setSelectedCells(prev => [...prev, ...colCells.filter(rc => !prev.some(([r, c]) => r === rc[0] && c === rc[1]))]);
    } else {
      setSelectedCells(colCells);
    }
  };

  const handleCellChange = (rowIdx, colIdx, newContent) => {
    const newCells = cells.map((row, r) =>
      row.map((cell, c) => 
        (r === rowIdx && c === colIdx) 
          ? { ...cell, content: newContent }
          : cell
      )
    );
    onEdit({ ...block, cells: newCells });
  };

  const handleCellBlur = () => {
    setEditingCell(null);
  };

  const handleClickOutside = (event) => {
    if (
      selected &&
      !event.target.closest('.table-cell') &&
      !event.target.closest('.table-cell-toolbar')
    ) {
      setSelectedCell(null);
    }
  };

  useEffect(() => {
    if (selected) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [selected]);

  const selectedCellData = selectedCells.length === 1 ? cells[selectedCells[0][0]][selectedCells[0][1]] : null;

  // In TableBlock:
  // Add at the top of TableBlock:
  const defaultColWidth = 120;
  const defaultRowHeight = 40;
  const columnWidths = block.columnWidths || Array(cells[0].length).fill(defaultColWidth);
  const rowHeights = block.rowHeights || Array(cells.length).fill(defaultRowHeight);

  // Handle column resize
  const handleColResize = (colIdx, delta) => {
    const newWidths = [...columnWidths];
    newWidths[colIdx] = Math.max(40, newWidths[colIdx] + delta);
    onEdit({ ...block, columnWidths: newWidths });
  };

  // Handle row resize
  const handleRowResize = (rowIdx, delta) => {
    const newHeights = [...rowHeights];
    newHeights[rowIdx] = Math.max(20, newHeights[rowIdx] + delta);
    onEdit({ ...block, rowHeights: newHeights });
  };

  return (
    <div style={{ position: 'relative', padding: '8px' }} ref={anchorRef}>
      {/* Delete and border toggle buttons */}
      {selected && (
        <>
          <Button
            type="text"
            size="small"
            onClick={onDelete}
            style={{ 
              position: 'absolute', 
              top: 4, 
              right: 4, 
              zIndex: 20, 
              color: '#d32f2f', 
              fontWeight: 'bold', 
              fontSize: 16, 
              lineHeight: 1, 
              padding: 0, 
              width: 24, 
              height: 24, 
              background: '#fff', 
              borderRadius: '50%', 
              boxShadow: '0 1px 4px #0002' 
            }}
            aria-label="Delete table"
          >
            ×
          </Button>
          <Button
            type="text"
            size="small"
            onClick={() => onEdit({ ...block, showBorders: !showBorders })}
            style={{ 
              position: 'absolute', 
              top: 4, 
              right: 32, 
              zIndex: 20, 
              color: showBorders ? '#1677ff' : '#999', 
              fontWeight: 'bold', 
              fontSize: 12, 
              lineHeight: 1, 
              padding: '2px 6px', 
              background: '#fff', 
              borderRadius: 4, 
              boxShadow: '0 1px 4px #0002',
              border: '1px solid #d9d9d9'
            }}
            aria-label="Toggle borders"
            title={showBorders ? "Hide borders" : "Show borders"}
          >
            ▢
          </Button>
        </>
      )}

      {/* Table */}
      <div style={{ border: selected ? '2px solid #1677ff' : '1px solid #d9d9d9', borderRadius: 4, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
          <thead>
            <tr>
              <th style={{ width: 32, background: '#fafafa', border: showBorders ? '1px solid #d9d9d9' : 'none' }}></th>
              {cells[0].map((_, colIdx) => (
                <th
                  key={colIdx}
                  style={{
                    background: '#fafafa',
                    border: showBorders ? '1px solid #d9d9d9' : 'none',
                    cursor: 'pointer',
                    position: 'relative',
                    width: columnWidths[colIdx],
                    minWidth: 40,
                  }}
                  onClick={e => handleColSelect(colIdx, e)}
                >
                  {String.fromCharCode(65 + colIdx)}
                  {/* Resize handle */}
                  <div
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 0,
                      width: 6,
                      height: '100%',
                      cursor: 'col-resize',
                      zIndex: 2,
                      userSelect: 'none',
                    }}
                    onMouseDown={e => {
                      e.stopPropagation();
                      const startX = e.clientX;
                      const startWidth = columnWidths[colIdx];
                      const onMouseMove = moveEvent => {
                        const delta = moveEvent.clientX - startX;
                        handleColResize(colIdx, delta);
                      };
                      const onMouseUp = () => {
                        window.removeEventListener('mousemove', onMouseMove);
                        window.removeEventListener('mouseup', onMouseUp);
                      };
                      window.addEventListener('mousemove', onMouseMove);
                      window.addEventListener('mouseup', onMouseUp);
                    }}
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cells.map((row, rowIdx) => (
              <tr key={rowIdx}>
                <td
                  style={{
                    background: '#fafafa',
                    border: showBorders ? '1px solid #d9d9d9' : 'none',
                    cursor: 'pointer',
                    textAlign: 'center',
                    fontWeight: 600,
                    position: 'relative',
                    height: rowHeights[rowIdx],
                    minHeight: 20,
                  }}
                  onClick={e => handleRowSelect(rowIdx, e)}
                >
                  {rowIdx + 1}
                  {/* Row resize handle */}
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      bottom: 0,
                      width: '100%',
                      height: 6,
                      cursor: 'row-resize',
                      zIndex: 2,
                      userSelect: 'none',
                    }}
                    onMouseDown={e => {
                      e.stopPropagation();
                      const startY = e.clientY;
                      const startHeight = rowHeights[rowIdx];
                      const onMouseMove = moveEvent => {
                        const delta = moveEvent.clientY - startY;
                        handleRowResize(rowIdx, delta);
                      };
                      const onMouseUp = () => {
                        window.removeEventListener('mousemove', onMouseMove);
                        window.removeEventListener('mouseup', onMouseUp);
                      };
                      window.addEventListener('mousemove', onMouseMove);
                      window.addEventListener('mouseup', onMouseUp);
                    }}
                  />
                </td>
                {row.map((cell, colIdx) => (
                  cell.hidden ? null : (
                    <td
                      key={colIdx}
                      className="table-cell"
                      colSpan={cell.colSpan || 1}
                      rowSpan={cell.rowSpan || 1}
                      style={{
                        border: showBorders ? '1px solid #d9d9d9' : 'none',
                        padding: '8px 12px',
                        background: isCellSelected(rowIdx, colIdx) ? '#e6f7ff' : cell.background,
                        fontWeight: cell.bold ? 'bold' : 'normal',
                        fontStyle: cell.italic ? 'italic' : 'normal',
                        textDecoration: cell.underline ? 'underline' : 'none',
                        fontFamily: cell.fontFamily,
                        fontSize: cell.fontSize,
                        color: cell.color,
                        textAlign: cell.align,
                        minWidth: 40,
                        width: columnWidths[colIdx],
                        height: rowHeights[rowIdx],
                        minHeight: 20,
                        cursor: selected ? 'pointer' : 'default',
                        position: 'relative',
                      }}
                      onClick={e => handleCellClick(rowIdx, colIdx, e)}
                      onDoubleClick={e => { e.stopPropagation(); if (selected) setEditingCell([rowIdx, colIdx]); }}
                    >
                      {editingCell && editingCell[0] === rowIdx && editingCell[1] === colIdx ? (
                        <Input
                          value={cell.content}
                          onChange={e => handleCellChange(rowIdx, colIdx, e.target.value)}
                          onBlur={handleCellBlur}
                          autoFocus
                          style={{ border: 'none', background: 'transparent', width: '100%', height: '100%', fontFamily: cell.fontFamily, fontSize: cell.fontSize, color: cell.color, fontWeight: cell.bold ? 'bold' : 'normal', fontStyle: cell.italic ? 'italic' : 'normal', textDecoration: cell.underline ? 'underline' : 'none' }}
                          onKeyDown={e => {
                            if (e.key === 'Tab') {
                              e.preventDefault();
                              let nextRow = rowIdx;
                              let nextCol = colIdx + (e.shiftKey ? -1 : 1);
                              if (nextCol >= row.length) {
                                nextCol = 0;
                                nextRow++;
                              } else if (nextCol < 0) {
                                nextRow--;
                                nextCol = row.length - 1;
                              }
                              if (nextRow >= 0 && nextRow < cells.length && nextCol >= 0 && nextCol < row.length) {
                                setEditingCell([nextRow, nextCol]);
                              }
                            }
                          }}
                        />
                      ) : (
                        <div style={{ fontFamily: cell.fontFamily, fontSize: cell.fontSize, color: cell.color, fontWeight: cell.bold ? 'bold' : 'normal', fontStyle: cell.italic ? 'italic' : 'normal', textDecoration: cell.underline ? 'underline' : 'none' }}>
                          {cell.content}
                          {cell.image && (<img src={cell.image} alt="" style={{ maxWidth: '100%', maxHeight: '60px', display: 'block', margin: '4px 0' }} />)}
                          {cell.link && (<a href={cell.link} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'underline' }}>🔗</a>)}
                        </div>
                      )}
                    </td>
                  )
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && selectedCells.length > 0 && (
        <TableCellToolbar
          cell={selectedCellData || cells[selectedCells[0][0]][selectedCells[0][1]]}
          selectedCell={selectedCells[0]}
          selectedCells={selectedCells}
          block={block}
          onEdit={onEdit}
          anchorRef={anchorRef}
          containerRef={containerRef}
        />
      )}
    </div>
  );
}

const Builder = forwardRef(({ mode, template, onBack, onSave, mergeTagDrag, existingBlocks, onBlocksChange }, ref) => {
  const [blocks, setBlocks] = useState(existingBlocks || template?.blocks || []);
  const [draggedType, setDraggedType] = useState(null);
  const [mergeTagDragState, setMergeTagDrag] = useState(null);
  const [activeBlockId, setActiveBlockId] = useState(null);
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [name, setName] = useState(template?.name || '');
  const [subject, setSubject] = useState(template?.subject || '');
  const [previewVisible, setPreviewVisible] = useState(false);
  const textareaRefs = useRef({});
  const [mergeTags, setMergeTags] = useState([]);
  const [mergeTagsLoading, setMergeTagsLoading] = useState(false);
  const [mergeTagsError, setMergeTagsError] = useState(null);
  const [collapsed, setCollapsed] = useState(false);
  const canvasRef = useRef();
  const [tableRows, setTableRows] = useState(2);
  const [tableCols, setTableCols] = useState(2);
  
  // Table creation modal state
  const [tableModalVisible, setTableModalVisible] = useState(false);
  const [pendingTableCreation, setPendingTableCreation] = useState(null);

  // Update blocks when existingBlocks prop changes
  useEffect(() => {
    if (existingBlocks && existingBlocks.length > 0) {
      setBlocks(existingBlocks);
    }
  }, [existingBlocks]);

  // Notify parent of block changes
  useEffect(() => {
    if (onBlocksChange) {
      onBlocksChange(blocks);
    }
  }, [blocks, onBlocksChange]);

  useEffect(() => {
    const fetchMergeTags = async () => {
      setMergeTagsLoading(true);
      setMergeTagsError(null);
      try {
        const res = await dynamicApi.getAll('/email-template/merge-tags/');
        setMergeTags(
          (res.data || []).map(tag => ({
            name: tag.display_name || tag.tag_name,
            value: `{{${tag.tag_name}}}`,
            description: tag.description || '',
          }))
        );
      } catch (err) {
        setMergeTagsError('Failed to load merge tags');
      }
      setMergeTagsLoading(false);
    };
    fetchMergeTags();
  }, []);

  // Expose insertMergeTag to parent via ref
  useImperativeHandle(ref, () => ({
    insertMergeTag: (tag) => {
      if (!activeBlockId) return;
      setBlocks(prevBlocks => prevBlocks.map(b => {
        if (b.id !== activeBlockId || b.type !== 'text') return b;
        // Try to insert at cursor position if possible
        const textarea = textareaRefs.current[activeBlockId];
        if (textarea && textarea.resizableTextArea?.textArea) {
          const el = textarea.resizableTextArea.textArea;
          const start = el.selectionStart;
          const end = el.selectionEnd;
          const before = b.content.slice(0, start);
          const after = b.content.slice(end);
          const newContent = before + tag + after;
          setTimeout(() => {
            el.focus();
            el.selectionStart = el.selectionEnd = start + tag.length;
          }, 0);
          return { ...b, content: newContent };
        } else {
          // Fallback: append
          return { ...b, content: (b.content || '') + tag };
        }
      }));
    },
    getBlocks: () => blocks,
    getHtmlContent: () => {
      // Generate HTML from blocks
      return blocks.map(block => {
        switch (block.type) {
          case 'text':
            return `<div style="font-size:${block.fontSize}px;color:${block.color};text-align:${block.align};font-family:${block.fontFamily};font-weight:${block.bold ? 'bold' : 'normal'};font-style:${block.italic ? 'italic' : 'normal'};text-decoration:${block.underline ? 'underline' : 'none'};">${block.content}</div>`;
          case 'image':
            return block.src ? `<img src="${block.src}" alt="${block.alt || ''}" style="max-width:100%;width:${block.width}px;" />` : '';
          case 'button':
            return `<div style="margin:16px 0;"><a href="${block.url}" style="background:${block.color};color:${block.textColor};padding:8px 20px;border-radius:${block.borderRadius}px;text-decoration:none;font-weight:${block.bold ? 'bold' : 500};font-family:${block.fontFamily};font-size:${block.fontSize}px;font-style:${block.italic ? 'italic' : 'normal'};text-decoration-line:${block.underline ? 'underline' : 'none'};">${block.label}</a></div>`;
          case 'divider':
            return `<hr style="margin:18px 0;border:0;border-top:${block.lineWidth || 1}px solid ${block.lineColor || '#eee'};" />`;
          case 'table':
            if (!block.cells) return '';
            return `<table style="width:100%;border-collapse:collapse;">${
              block.cells.map(row => `<tr>${
                row.map(cell => cell.hidden ? '' : `<td style="font-family:${cell.fontFamily};font-size:${cell.fontSize}px;color:${cell.color};text-align:${cell.align};font-weight:${cell.bold ? 'bold' : 'normal'};font-style:${cell.italic ? 'italic' : 'normal'};text-decoration:${cell.underline ? 'underline' : 'none'};background:${cell.background};">${cell.content || ''}${cell.image ? `<img src="${cell.image}" style="max-width:100%;max-height:60px;display:block;margin:4px 0;" />` : ''}${cell.link ? `<a href="${cell.link}" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;">🔗</a>` : ''}</td>`).join('')
              }</tr>`).join('')
            }</table>`;
          default:
            return '';
        }
      }).join('');
    }
  }));

  // Handle drag from palette
  const handlePaletteDragStart = (type, rows, cols) => {
    if (type === 'table') {
      // For table, show modal instead of immediate drag
      setPendingTableCreation({ type, rows, cols });
      setTableModalVisible(true);
      setDraggedType(null); // Don't set dragged type for table
    } else {
      setDraggedType({ type, rows, cols });
    }
  };
  
  const handlePaletteDragEnd = () => setDraggedType(null);

  // Handle table creation confirmation
  const handleTableCreationConfirm = (tableConfig) => {
    pushUndo(blocks);
    const newBlock = {
      id: Date.now().toString(),
      type: 'table',
      rows: tableConfig.rows,
      cols: tableConfig.cols,
      showBorders: true, // Default to showing borders
      cells: Array.from({ length: tableConfig.rows }, (_, rowIdx) =>
        Array.from({ length: tableConfig.cols }, (_, colIdx) => ({
          content: `Cell ${rowIdx + 1}-${colIdx + 1}`,
          fontFamily: FONT_FAMILIES[0].value,
          fontSize: 14,
          color: '#000000',
          align: 'left',
          bold: false,
          italic: false,
          underline: false,
          bullets: false,
          numbering: false,
          image: null,
          link: null,
          background: '#ffffff',
          isHeader: false
        }))
      )
    };
    setBlocks([...blocks, newBlock]);
    setTableModalVisible(false);
    setPendingTableCreation(null);
    setRedoStack([]);
  };

  const handleTableCreationCancel = () => {
    setTableModalVisible(false);
    setPendingTableCreation(null);
  };

  // Handle drop on canvas
  const handleCanvasDrop = (event) => {
    if (draggedType) {
      pushUndo(blocks);
      setBlocks([...blocks, { id: Date.now().toString(), ...getDefaultBlock(draggedType.type) }]);
      setDraggedType(null);
      setRedoStack([]);
    }
  };

  // Handle block reorder
  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (active.id !== over?.id) {
      pushUndo(blocks);
      const oldIndex = blocks.findIndex(b => b.id === active.id);
      const newIndex = blocks.findIndex(b => b.id === over.id);
      setBlocks(arrayMove(blocks, oldIndex, newIndex));
      setRedoStack([]);
    }
  };

  // Edit block
  const handleEditBlock = (id, newBlock) => {
    pushUndo(blocks);
    setBlocks(blocks.map(b => (b.id === id ? { ...b, ...newBlock } : b)));
    setRedoStack([]);
  };

  // Delete block
  const handleDeleteBlock = (id) => {
    pushUndo(blocks);
    setBlocks(blocks.filter(b => b.id !== id));
    if (activeBlockId === id) setActiveBlockId(null);
    setRedoStack([]);
  };

  // Duplicate block
  const handleDuplicateBlock = (id) => {
    const idx = blocks.findIndex(b => b.id === id);
    if (idx !== -1) {
      pushUndo(blocks);
      const newBlock = { ...blocks[idx], id: Date.now().toString() };
      const newBlocks = [...blocks.slice(0, idx + 1), newBlock, ...blocks.slice(idx + 1)];
      setBlocks(newBlocks);
      setActiveBlockId(null);
      setRedoStack([]);
    }
  };

  // Undo/Redo logic
  const pushUndo = (current) => setUndoStack(stack => [...stack, JSON.parse(JSON.stringify(current))]);
  const handleUndo = () => {
    if (undoStack.length > 0) {
      setRedoStack(stack => [...stack, JSON.parse(JSON.stringify(blocks))]);
      const prev = undoStack[undoStack.length - 1];
      setBlocks(prev);
      setUndoStack(stack => stack.slice(0, -1));
    }
  };
  const handleRedo = () => {
    if (redoStack.length > 0) {
      setUndoStack(stack => [...stack, JSON.parse(JSON.stringify(blocks))]);
      const next = redoStack[redoStack.length - 1];
      setBlocks(next);
      setRedoStack(stack => stack.slice(0, -1));
    }
  };

  // Merge tag drag handlers
  const handleMergeTagDragStart = (tag) => {
    setMergeTagDrag(tag.value);
    // Set dataTransfer for HTML5 drag-and-drop
    window._mergeTagDragValue = tag.value; // fallback for synthetic events
  };
  const handleMergeTagDragEnd = () => setMergeTagDrag(null);

  // Select block
  const handleSelectBlock = (id) => setActiveBlockId(id);
  const selectedBlock = blocks.find(b => b.id === activeBlockId);
  const handleStyleChange = (newBlock) => {
    if (activeBlockId) handleEditBlock(activeBlockId, newBlock);
  };

  // Save handler
  const handleSave = () => {
    if (onSave) {
      onSave({ name, subject, blocks });
    }
  };

  return (
    <Card title={
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <span>Email Template Builder ({mode})</span>
        <Button onClick={() => setPreviewVisible(true)} style={{ marginLeft: 'auto' }}>Preview</Button>
        {onBack && <Button onClick={onBack}>Back</Button>}
        {onSave && <Button type="primary" onClick={handleSave}>Save</Button>}
      </div>
    }>
      {/* Name and Subject fields */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={8}>
          <Input
            placeholder="Template Name"
            value={name}
            onChange={e => setName(e.target.value)}
            maxLength={255}
          />
        </Col>
        <Col span={16}>
          <Input
            placeholder="Subject"
            value={subject}
            onChange={e => setSubject(e.target.value)}
            maxLength={500}
          />
        </Col>
      </Row>
      <div style={{ display: 'flex', gap: 0, position: 'relative' }}>
        {/* Collapsible Block & Merge Tag Panel */}
        <div style={{
          width: collapsed ? 0 : 200,
          minWidth: collapsed ? 0 : 180,
          maxWidth: 220,
          transition: 'width 0.2s, min-width 0.2s',
          overflow: 'hidden',
          background: '#fff',
          borderRight: '1px solid #f0f0f0',
          position: 'relative',
          zIndex: 2,
          boxShadow: collapsed ? 'none' : '2px 0 4px #f0f0f0',
          padding: collapsed ? 0 : 12,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
        }}>
          {!collapsed && (
            <>
              <h4>Blocks</h4>
              {BLOCK_TYPES.map(b => (
                <div key={b.type} style={{ width: '100%', marginBottom: 8 }}>
                  {b.type === 'table' ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span>Rows:</span>
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={tableRows}
                          onChange={e => setTableRows(Math.max(1, Math.min(10, Number(e.target.value))))}
                          style={{ width: 36, padding: '2px 4px', fontSize: 14, border: '1px solid #d9d9d9', borderRadius: 4, outline: 'none', appearance: 'none', MozAppearance: 'textfield', WebkitAppearance: 'none' }}
                        />
                        <span>Cols:</span>
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={tableCols}
                          onChange={e => setTableCols(Math.max(1, Math.min(10, Number(e.target.value))))}
                          style={{ width: 36, padding: '2px 4px', fontSize: 14, border: '1px solid #d9d9d9', borderRadius: 4, outline: 'none', appearance: 'none', MozAppearance: 'textfield', WebkitAppearance: 'none' }}
                        />
                      </div>
                      <Button
                        style={{ width: '100%', marginTop: 4 }}
                        onClick={() => {
                          const newBlock = getDefaultBlock('table', tableRows, tableCols);
                          pushUndo(blocks);
                          setBlocks([...blocks, { ...newBlock, id: Date.now().toString() }]);
                          setRedoStack([]);
                        }}
                      >
                        Add Table
                      </Button>
                    </div>
                  ) : (
                    <Button
                      style={{ width: '100%' }}
                      draggable
                      onDragStart={() => handlePaletteDragStart(b.type)}
                      onDragEnd={handlePaletteDragEnd}
                    >
                      {b.label}
                    </Button>
                  )}
                </div>
              ))}
              <MergeTagPanel
                tags={mergeTags}
                onDragStart={handleMergeTagDragStart}
                onDragEnd={handleMergeTagDragEnd}
              />
            </>
          )}
          {/* Collapse button */}
          {!collapsed && (
            <Button
              icon={<MenuFoldOutlined />}
              size="small"
              style={{ position: 'absolute', top: 8, right: -18, zIndex: 3, borderRadius: '0 4px 4px 0', boxShadow: '0 0 4px #eee' }}
              onClick={() => setCollapsed(true)}
            />
          )}
        </div>
        {/* Expand button when collapsed */}
        {collapsed && (
          <Button
            icon={<MenuUnfoldOutlined />}
            size="small"
            style={{ position: 'absolute', left: 0, top: 8, zIndex: 3, borderRadius: '0 4px 4px 0', boxShadow: '0 0 4px #eee' }}
            onClick={() => setCollapsed(false)}
          />
        )}
        {/* Canvas & Style Controls */}
        <div style={{ flex: 1, minHeight: 300, transition: 'margin-left 0.2s', marginLeft: collapsed ? 0 : 0 }}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <Button onClick={handleUndo} disabled={undoStack.length === 0}>Undo</Button>
            <Button onClick={handleRedo} disabled={redoStack.length === 0}>Redo</Button>
          </div>
          <BlockStyleControls block={blocks.find(b => b.id === activeBlockId && !['text', 'image', 'divider', 'button'].includes(blocks.find(b => b.id === activeBlockId)?.type))} onChange={handleStyleChange} />
          <div
            ref={canvasRef}
            style={{ minHeight: 300, background: '#fafafa', border: '1px dashed #d9d9d9', padding: 16, position: 'relative' }}
            onDragOver={e => e.preventDefault()}
            onDrop={handleCanvasDrop}
            onClick={e => {
              if (e.target === e.currentTarget) setActiveBlockId(null);
            }}
          >
            <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={blocks.map(b => b.id)} strategy={verticalListSortingStrategy}>
                {blocks.length === 0 && <div style={{ color: '#bbb' }}>Drag blocks here</div>}
                {blocks.map((block, idx) => (
                  <DraggableBlock
                    key={block.id}
                    id={block.id}
                    block={block}
                    onEdit={handleEditBlock}
                    onDelete={handleDeleteBlock}
                    onDuplicate={handleDuplicateBlock}
                    mergeTagDrag={mergeTagDrag}
                    onMergeTagDrop={handleMergeTagDragEnd}
                    selected={activeBlockId === block.id}
                    onSelect={handleSelectBlock}
                    textareaRefs={textareaRefs}
                    onFocus={() => {}}
                    onBlur={() => {}}
                    canvasRef={canvasRef}
                  />
                ))}
              </SortableContext>
            </DndContext>
          </div>
        </div>
      </div>
      <Modal
        open={previewVisible}
        onCancel={() => setPreviewVisible(false)}
        footer={null}
        width={600}
        title="Email Preview"
      >
        <EmailPreview blocks={blocks} />
      </Modal>
      
      {/* Table Creation Modal */}
      <TableCreationModal
        visible={tableModalVisible}
        onCancel={handleTableCreationCancel}
        onConfirm={handleTableCreationConfirm}
      />
    </Card>
  );
});

export default Builder; 
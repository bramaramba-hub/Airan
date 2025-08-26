import React from 'react';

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

export default EmailPreview; 
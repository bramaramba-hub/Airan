import React from 'react';

function QuotationPreview({ quotationData }) {
  if (!quotationData) return null;
  const {
    studyTitle = '',
    quotationDate = '',
    expiration = '',
    protocolNumber = '',
    drugName = '',
    orderLines = [],
    message = ''
  } = quotationData;

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', color: '#333', fontSize: 14 }}>
      {/* Message */}
      {message && (
        <div style={{ marginBottom: 16 }}>
          <strong>Message:</strong>
          <div style={{ whiteSpace: 'pre-line', marginTop: 4 }}>{message}</div>
        </div>
      )}
      {/* Header */}
      <div style={{ background: '#f5f5f5', color: '#222', padding: 8, textAlign: 'center', borderRadius: 6, marginBottom: 12 }}>
        <span style={{ fontWeight: 600, fontSize: 16 }}>Quotation</span>
        {studyTitle && <div style={{ fontSize: 13 }}>Study: {studyTitle}</div>}
      </div>
      {/* Quotation Details */}
      <div style={{ background: '#fff', borderRadius: 5, padding: 12, marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span><strong>Study Title:</strong></span>
          <span>{studyTitle}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span><strong>Quotation Date:</strong></span>
          <span>{quotationDate}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span><strong>Expiration Date:</strong></span>
          <span>{expiration}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span><strong>Protocol Number:</strong></span>
          <span>{protocolNumber}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span><strong>Drug/Molecule:</strong></span>
          <span>{drugName}</span>
        </div>
      </div>
      {/* Products Table */}
      {orderLines && orderLines.length > 0 && orderLines[0].product && (
        <div style={{ background: '#fff', borderRadius: 5, padding: 12 }}>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>Products &amp; Services</div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f2f2f2' }}>
                <th style={{ border: '1px solid #ddd', padding: 6, textAlign: 'left' }}>Product</th>
                <th style={{ border: '1px solid #ddd', padding: 6, textAlign: 'left' }}>Description</th>
                <th style={{ border: '1px solid #ddd', padding: 6, textAlign: 'right' }}>Quantity</th>
                <th style={{ border: '1px solid #ddd', padding: 6, textAlign: 'right' }}>Unit Price</th>
                <th style={{ border: '1px solid #ddd', padding: 6, textAlign: 'right' }}>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {orderLines.filter(line => line.product).map((line, idx) => (
                <tr key={idx}>
                  <td style={{ border: '1px solid #ddd', padding: 6 }}>{line.product}</td>
                  <td style={{ border: '1px solid #ddd', padding: 6 }}>{line.description}</td>
                  <td style={{ border: '1px solid #ddd', padding: 6, textAlign: 'right' }}>{line.qty}</td>
                  <td style={{ border: '1px solid #ddd', padding: 6, textAlign: 'right' }}>${parseFloat(line.unitPrice || 0).toFixed(2)}</td>
                  <td style={{ border: '1px solid #ddd', padding: 6, textAlign: 'right' }}>${parseFloat(line.subtotal || 0).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {/* Footer */}
      <div style={{ background: '#f5f5f5', color: '#222', padding: 8, textAlign: 'center', borderRadius: 6, marginTop: 12, fontSize: 13 }}>
        Thank you for your business!<br />Cortex ERP System
      </div>
    </div>
  );
}

export default QuotationPreview; 
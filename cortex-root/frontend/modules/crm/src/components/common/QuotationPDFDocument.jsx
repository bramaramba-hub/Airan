import React from 'react';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    fontSize: 11,
    padding: 24,
    color: '#222',
    backgroundColor: '#fff',
  },
  section: {
    marginBottom: 12,
  },
  header: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
    color: '#1a7f37',
  },
  label: {
    fontWeight: 'bold',
    marginRight: 4,
  },
  row: {
    flexDirection: 'row',
    marginBottom: 2,
  },
  table: {
    display: 'table',
    width: 'auto',
    marginTop: 8,
    borderStyle: 'solid',
    borderWidth: 1,
    borderColor: '#bbb',
  },
  tableRow: {
    flexDirection: 'row',
  },
  tableHeader: {
    backgroundColor: '#f2f2f2',
    fontWeight: 'bold',
  },
  tableCell: {
    borderRightWidth: 1,
    borderRightColor: '#bbb',
    borderBottomWidth: 1,
    borderBottomColor: '#bbb',
    padding: 4,
    flexGrow: 1,
    fontSize: 10,
  },
  tableCellHeader: {
    fontWeight: 'bold',
    backgroundColor: '#f2f2f2',
  },
  footer: {
    marginTop: 16,
    textAlign: 'center',
    fontSize: 10,
    color: '#888',
  },
});

const QuotationPDFDocument = ({ quotationData }) => {
  if (!quotationData) return null;
  const {
    customer = '',
    studyTitle = '',
    quotationDate = '',
    expiration = '',
    protocolNumber = '',
    drugName = '',
    salesperson = '',
    paymentTerms = '',
    pricelist = '',
    orderLines = [],
    // Add more fields as needed
  } = quotationData;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.header}>Quotation</Text>
        <View style={styles.section}>
          <View style={styles.row}><Text style={styles.label}>Customer:</Text><Text>{customer}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Study Title:</Text><Text>{studyTitle}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Quotation Date:</Text><Text>{quotationDate}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Expiration Date:</Text><Text>{expiration}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Protocol Number:</Text><Text>{protocolNumber}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Drug/Molecule:</Text><Text>{drugName}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Salesperson:</Text><Text>{salesperson}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Payment Terms:</Text><Text>{paymentTerms}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Pricelist:</Text><Text>{pricelist}</Text></View>
        </View>
        {/* Products Table */}
        {orderLines && orderLines.length > 0 && orderLines[0].product && (
          <View style={styles.table}>
            <View style={[styles.tableRow, styles.tableHeader]}>
              <Text style={[styles.tableCell, styles.tableCellHeader]}>Product</Text>
              <Text style={[styles.tableCell, styles.tableCellHeader]}>Description</Text>
              <Text style={[styles.tableCell, styles.tableCellHeader]}>Quantity</Text>
              <Text style={[styles.tableCell, styles.tableCellHeader]}>Unit Price</Text>
              <Text style={[styles.tableCell, styles.tableCellHeader]}>Subtotal</Text>
            </View>
            {orderLines.filter(line => line.product).map((line, idx) => (
              <View style={styles.tableRow} key={idx}>
                <Text style={styles.tableCell}>{line.product}</Text>
                <Text style={styles.tableCell}>{line.description}</Text>
                <Text style={styles.tableCell}>{line.qty}</Text>
                <Text style={styles.tableCell}>${parseFloat(line.unitPrice || 0).toFixed(2)}</Text>
                <Text style={styles.tableCell}>${parseFloat(line.subtotal || 0).toFixed(2)}</Text>
              </View>
            ))}
          </View>
        )}
        <Text style={styles.footer}>Thank you for your business!{"\n"}Cortex ERP System</Text>
      </Page>
    </Document>
  );
};

export default QuotationPDFDocument; 
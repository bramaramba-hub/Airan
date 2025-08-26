import React, { useState, useEffect } from 'react';
import { User, Calendar, Tag, FileText, DollarSign, Plus, X, ArrowLeft } from 'lucide-react';

function SalesQuotationForm({ id, onClose }) {
  const [tab, setTab] = useState('order');
  const [status, setStatus] = useState('Draft');
  const [orderLines, setOrderLines] = useState([
    { product: '', description: '', qty: 1, uom: '', unitPrice: 0, taxes: 0, subtotal: 0 }
  ]);
  const [form, setForm] = useState({
    customer: '',
    studyTitle: '',
    expiration: '',
    pricelist: '',
    protocolNumber: '',
    paymentTerms: '',
    quotationDate: new Date().toISOString().slice(0,10),
    drugName: '',
    salesperson: '',
  });
  const [products, setProducts] = useState([]);
  const [uoms, setUoms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Additional state for Other Info tab dropdowns
  const [salespersons, setSalespersons] = useState([]);
  const [salesTeams, setSalesTeams] = useState([]);
  const [paymentTerms, setPaymentTerms] = useState([]);
  const [pricelists, setPricelists] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [mediums, setMediums] = useState([]);
  const [sources, setSources] = useState([]);
  const [analyticAccounts, setAnalyticAccounts] = useState([]);
  const [shippingPolicies, setShippingPolicies] = useState([]);
  const [customers, setCustomers] = useState([]);

  // Fetch all lookup data on mount
  useEffect(() => {
    async function fetchLookups() {
      try {
        setLoading(true);
        const [
          prodRes, 
          uomRes, 
          salespersonRes, 
          salesTeamRes, 
          paymentTermRes, 
          pricelistRes,
          campaignRes,
          mediumRes,
          sourceRes,
          analyticAccountRes,
          shippingPolicyRes,
          customerRes
        ] = await Promise.all([
          fetch('/api/crm/products'),
          fetch('/api/crm/uoms'),
          fetch('/api/sys/users'),
          fetch('/api/crm/sales_teams'),
          fetch('/api/crm/payment_terms'),
          fetch('/api/crm/pricelists'),
          fetch('/api/crm/campaigns'),
          fetch('/api/crm/mediums'),
          fetch('/api/crm/sources'),
          fetch('/api/crm/analytic_accounts'),
          fetch('/api/crm/shipping_policies'),
          fetch('/api/partners')
        ]);
        
        const products = await prodRes.json();
        const uoms = await uomRes.json();
        const salespersons = await salespersonRes.json();
        const salesTeams = await salesTeamRes.json();
        const paymentTerms = await paymentTermRes.json();
        const pricelists = await pricelistRes.json();
        const campaigns = await campaignRes.json();
        const mediums = await mediumRes.json();
        const sources = await sourceRes.json();
        const analyticAccounts = await analyticAccountRes.json();
        const shippingPolicies = await shippingPolicyRes.json();
        const customers = await customerRes.json();
        
        setProducts(products);
        setUoms(uoms);
        setSalespersons(salespersons);
        setSalesTeams(salesTeams);
        setPaymentTerms(paymentTerms);
        setPricelists(pricelists);
        setCampaigns(campaigns);
        setMediums(mediums);
        setSources(sources);
        setAnalyticAccounts(analyticAccounts);
        setShippingPolicies(shippingPolicies);
        setCustomers(customers);
        // Add logging for debugging
        console.log('products', products);
        console.log('uoms', uoms);
        console.log('salespersons', salespersons);
        console.log('salesTeams', salesTeams);
        console.log('paymentTerms', paymentTerms);
        console.log('pricelists', pricelists);
        console.log('campaigns', campaigns);
        console.log('mediums', mediums);
        console.log('sources', sources);
        console.log('analyticAccounts', analyticAccounts);
        console.log('shippingPolicies', shippingPolicies);
        console.log('customers', customers);
      } catch (err) {
        console.error('Error fetching lookups:', err);
        setError('Failed to load some lookup data');
      } finally {
        setLoading(false);
      }
    }
    fetchLookups();
  }, []);

  // Load quotation details if id is not 'new'
  useEffect(() => {
    async function fetchQuotation() {
    if (id && id !== 'new') {
        setLoading(true);
        try {
          const res = await fetch(`/api/crm/sale_orders/${id}`);
          if (!res.ok) throw new Error('Failed to fetch quotation');
          const data = await res.json();
          setForm({
            customer: data.partner_id || '',
            studyTitle: data.study_title || '',
            expiration: data.validity_date || '',
            pricelist: data.pricelist_id || '',
            protocolNumber: data.protocol_id || '',
            paymentTerms: data.payment_term_id || '',
            quotationDate: data.date_order ? data.date_order.slice(0,10) : '',
            drugName: data.drug_name || '',
            salesperson: data.user_id || '',
          });
          setOrderLines(
            data.order_lines.map(line => ({
              product: line.product_id,
              description: line.name,
              qty: line.product_uom_qty,
              uom: line.product_uom,
              unitPrice: line.price_unit,
              taxes: 0, // Map taxes if needed
              subtotal: line.price_subtotal
            }))
          );
          setStatus(data.state || 'Draft');
        } catch (err) {
          setError('Failed to load quotation');
        } finally {
          setLoading(false);
      }
    } else {
      setForm({
        customer: '',
        studyTitle: '',
        expiration: '',
        pricelist: '',
        protocolNumber: '',
        paymentTerms: '',
        quotationDate: new Date().toISOString().slice(0,10),
        drugName: '',
        salesperson: '',
      });
        setOrderLines([{ product: '', description: '', qty: 1, uom: '', unitPrice: 0, taxes: 0, subtotal: 0 }]);
      setStatus('Draft');
      }
    }
    fetchQuotation();
  }, [id]);

  // Auto-fill UoM when product is selected
  const handleOrderLineChange = async (idx, field, value) => {
    setOrderLines(lines => lines.map((line, i) => {
      if (i !== idx) return line;
      let updated = { ...line, [field]: value };
      if (field === 'product' && value) {
        // Fetch UoM for selected product
        fetch(`/api/crm/products/${value}/uom`).then(res => res.json()).then(data => {
          setOrderLines(lines2 => lines2.map((l2, j) => j === idx ? { ...l2, uom: data.uom_id } : l2));
        });
      }
      if (field === 'qty' || field === 'unitPrice') {
        updated.subtotal = (field === 'qty' ? value : line.qty) * (field === 'unitPrice' ? value : line.unitPrice);
      }
      return updated;
    }));
  };

  const handleAddOrderLine = () => {
    setOrderLines([...orderLines, { product: '', description: '', qty: 1, uom: '', unitPrice: 0, taxes: 0, subtotal: 0 }]);
  };
  const handleRemoveOrderLine = (idx) => {
    setOrderLines(lines => lines.filter((_, i) => i !== idx));
  };

  // Save handler
  const handleSave = async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = {
        name: form.studyTitle || 'Quotation',
        date_order: form.quotationDate,
        partner_id: form.customer,
        user_id: form.salesperson,
        order_lines: orderLines.map(line => ({
          product_id: line.product,
          name: line.description,
          product_uom_qty: line.qty,
          product_uom: line.uom,
          price_unit: line.unitPrice,
          price_subtotal: line.subtotal,
          price_total: line.subtotal // For now, same as subtotal
        }))
      };
      const method = id && id !== 'new' ? 'PUT' : 'POST';
      const url = id && id !== 'new' ? `/api/crm/sale_orders/${id}` : '/api/crm/sale_orders';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Failed to save quotation');
      // Optionally, handle success (e.g., show message, close form, reload list)
      onClose && onClose();
    } catch (err) {
      setError('Failed to save quotation');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-6 px-2 w-full bg-transparent">
      {/* Back to Quotations link */}
      <div className="mb-4">
        <button 
          onClick={onClose}
          className="flex items-center text-green-700 hover:text-green-800 font-medium text-xs transition-colors"
        >
          <ArrowLeft size={14} className="mr-1" />
          Back to Quotations
        </button>
      </div>

      {/* Main form card */}
      <div className="bg-white rounded-xl shadow p-4 md:p-6 mb-6 w-full">
        {/* Top action bar */}
        <div className="flex justify-between items-center mb-4">
          <div className="flex gap-2">
            <button className="bg-blue-600 text-white px-3 py-1.5 rounded text-xs font-semibold hover:bg-blue-700 transition-colors" onClick={handleSave} disabled={loading}>SAVE</button>
            <button className="bg-blue-500 text-white px-3 py-1.5 rounded text-xs font-semibold hover:bg-blue-600 transition-colors">SEND BY EMAIL</button>
            <button className="bg-blue-500 text-white px-3 py-1.5 rounded text-xs font-semibold hover:bg-blue-600 transition-colors">UPDATE LEAD STATUS</button>
            <button className="bg-green-600 text-white px-3 py-1.5 rounded text-xs font-semibold hover:bg-green-700 transition-colors">CONFIRM</button>
          </div>
          <div className="flex items-center text-xs font-medium text-gray-600">
            <button 
              className={`${status === 'Draft' ? 'text-green-700 font-semibold' : 'hover:text-green-700'}`}
              onClick={() => setStatus('Draft')}
            >
              Draft
            </button>
            <span className="mx-2 text-gray-400">/</span>
            <button 
              className={`${status === 'Quotation' ? 'text-green-700 font-semibold' : 'hover:text-green-700'}`}
              onClick={() => setStatus('Quotation')}
            >
              Quotation
            </button>
            <span className="mx-2 text-gray-400">/</span>
            <button 
              className={`${status === 'Sales Order' ? 'text-green-700 font-semibold' : 'hover:text-green-700'}`}
              onClick={() => setStatus('Sales Order')}
            >
              Sales Order
            </button>
          </div>
        </div>

        {error && <div className="text-red-600 text-xs mb-2">{error}</div>}
        {loading && <div className="text-gray-500 text-xs mb-2">Loading...</div>}

        {/* Form fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="flex items-center text-green-900 font-semibold text-xs mb-1">
              <User size={14} className="mr-1" /> Customer
            </label>
            <select 
              className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs focus:ring-2 focus:ring-green-500 focus:border-green-500" 
              value={form.customer} 
              onChange={e => setForm(f => ({ ...f, customer: e.target.value }))}
            >
              <option value="">Select Customer</option>
              {customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name || customer.username || customer.email || 'Unknown'}</option>)}
            </select>

            <label className="flex items-center text-green-900 font-semibold text-xs mb-1">
              <Calendar size={14} className="mr-1" /> Expiration
            </label>
            <input 
              type="date" 
              className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs focus:ring-2 focus:ring-green-500 focus:border-green-500" 
              value={form.expiration} 
              onChange={e => setForm(f => ({ ...f, expiration: e.target.value }))} 
              placeholder="dd-mm-yyyy" 
            />

            <label className="flex items-center text-green-900 font-semibold text-xs mb-1">
              <Tag size={14} className="mr-1" /> Protocol Number
            </label>
            <input 
              type="text" 
              className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs focus:ring-2 focus:ring-green-500 focus:border-green-500" 
              value={form.protocolNumber} 
              onChange={e => setForm(f => ({ ...f, protocolNumber: e.target.value }))} 
              placeholder="Enter protocol number" 
            />

            <label className="flex items-center text-green-900 font-semibold text-xs mb-1">
              <DollarSign size={14} className="mr-1" /> Payment Terms
            </label>
            <select 
              className="w-full border border-gray-300 rounded px-2 py-1 text-xs focus:ring-2 focus:ring-green-500 focus:border-green-500" 
              value={form.paymentTerms} 
              onChange={e => setForm(f => ({ ...f, paymentTerms: e.target.value }))}
            >
              <option value="">Select Payment Terms</option>
              {paymentTerms.map(term => <option key={term.id} value={term.id}>{term.name || term.username || term.email || 'Unknown'}</option>)}
            </select>
          </div>

          <div>
            <label className="flex items-center text-green-900 font-semibold text-xs mb-1">
              <FileText size={14} className="mr-1" /> Study Title
            </label>
            <input 
              type="text" 
              className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs focus:ring-2 focus:ring-green-500 focus:border-green-500" 
              value={form.studyTitle} 
              onChange={e => setForm(f => ({ ...f, studyTitle: e.target.value }))} 
              placeholder="Enter study title" 
            />

            <label className="flex items-center text-green-900 font-semibold text-xs mb-1">
              <DollarSign size={14} className="mr-1" /> Pricelist
            </label>
            <select 
              className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs focus:ring-2 focus:ring-green-500 focus:border-green-500" 
              value={form.pricelist} 
              onChange={e => setForm(f => ({ ...f, pricelist: e.target.value }))}
            >
              <option value="">Select Pricelist</option>
              {pricelists.map(list => <option key={list.id} value={list.id}>{list.name || list.username || list.email || 'Unknown'}</option>)}
            </select>

            <label className="flex items-center text-green-900 font-semibold text-xs mb-1">
              <Calendar size={14} className="mr-1" /> Quotation Date
            </label>
            <input 
              type="date" 
              className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs focus:ring-2 focus:ring-green-500 focus:border-green-500" 
              value={form.quotationDate} 
              onChange={e => setForm(f => ({ ...f, quotationDate: e.target.value }))} 
            />

            <label className="flex items-center text-green-900 font-semibold text-xs mb-1">
              <FileText size={14} className="mr-1" /> Drug/Molecule Name
            </label>
            <input 
              type="text" 
              className="w-full border border-gray-300 rounded px-2 py-1 text-xs focus:ring-2 focus:ring-green-500 focus:border-green-500" 
              value={form.drugName} 
              onChange={e => setForm(f => ({ ...f, drugName: e.target.value }))} 
              placeholder="Enter drug/molecule name" 
            />
          </div>
        </div>

        {/* Tabs for Order Lines / Other Info */}
        <div className="flex gap-2 border-b border-gray-200 mb-2">
          <button 
            className={`flex items-center gap-2 px-3 py-1.5 rounded-t font-semibold border-b-2 transition-colors text-xs ${
              tab === 'order' 
                ? 'text-green-700 border-green-600 bg-white' 
                : 'text-gray-500 border-transparent hover:text-green-700 hover:border-green-600 bg-gray-50'
            }`} 
            onClick={() => setTab('order')}
          >
            <FileText size={14} /> Order Lines
          </button>
          <button 
            className={`flex items-center gap-2 px-3 py-1.5 rounded-t font-semibold border-b-2 transition-colors text-xs ${
              tab === 'other' 
                ? 'text-green-700 border-green-600 bg-white' 
                : 'text-gray-500 border-transparent hover:text-green-700 hover:border-green-600 bg-gray-50'
            }`} 
            onClick={() => setTab('other')}
          >
            <InfoIcon /> Other Info
          </button>
        </div>

        {tab === 'order' && (
          <div className="overflow-x-auto bg-white rounded-xl shadow p-3">
            <table className="min-w-full text-xs mb-2">
              <thead>
                <tr className="" style={{ backgroundColor: '#F5FAF5' }}>
                  <th className="p-2 text-left font-semibold">Product</th>
                  <th className="p-2 text-left font-semibold">Description</th>
                  <th className="p-2 text-right font-semibold">Quantity</th>
                  <th className="p-2 text-left font-semibold">UoM</th>
                  <th className="p-2 text-right font-semibold">Unit Price</th>
                  <th className="p-2 text-right font-semibold">Taxes</th>
                  <th className="p-2 text-right font-semibold">Subtotal</th>
                  <th className="p-2 text-center font-semibold"></th>
                </tr>
              </thead>
              <tbody>
                {orderLines.map((line, idx) => (
                  <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="p-2">
                      <select 
                        className="border border-gray-300 rounded px-2 py-1 text-xs w-full focus:ring-2 focus:ring-green-500 focus:border-green-500" 
                        value={line.product} 
                        onChange={e => handleOrderLineChange(idx, 'product', e.target.value)}
                      >
                        <option value="">Select Product</option>
                        {products.map(p => <option key={p.id} value={p.id}>{p.name || p.username || p.email || 'Unknown'}</option>)}
                      </select>
                    </td>
                    <td className="p-2">
                      <input 
                        className="border border-gray-300 rounded px-2 py-1 text-xs w-full focus:ring-2 focus:ring-green-500 focus:border-green-500" 
                        placeholder="Description" 
                        value={line.description} 
                        onChange={e => handleOrderLineChange(idx, 'description', e.target.value)} 
                      />
                    </td>
                    <td className="p-2 text-right">
                      <input 
                        className="border border-gray-300 rounded px-2 py-1 text-xs w-12 text-right focus:ring-2 focus:ring-green-500 focus:border-green-500" 
                        type="number" 
                        value={line.qty} 
                        onChange={e => handleOrderLineChange(idx, 'qty', Number(e.target.value))} 
                      />
                    </td>
                    <td className="p-2">
                      <select 
                        className="border border-gray-300 rounded px-2 py-1 text-xs w-full focus:ring-2 focus:ring-green-500 focus:border-green-500" 
                        value={line.uom} 
                        onChange={e => handleOrderLineChange(idx, 'uom', e.target.value)}
                      >
                        <option value="">Select UoM</option>
                        {uoms.map(u => <option key={u.id} value={u.id}>{u.name || u.username || u.email || 'Unknown'}</option>)}
                      </select>
                    </td>
                    <td className="p-2 text-right">
                      <input 
                        className="border border-gray-300 rounded px-2 py-1 text-xs w-16 text-right focus:ring-2 focus:ring-green-500 focus:border-green-500" 
                        type="number" 
                        value={line.unitPrice} 
                        onChange={e => handleOrderLineChange(idx, 'unitPrice', Number(e.target.value))} 
                      />
                    </td>
                    <td className="p-2 text-right">
                      <input 
                        className="border border-gray-300 rounded px-2 py-1 text-xs w-12 text-right focus:ring-2 focus:ring-green-500 focus:border-green-500" 
                        type="number" 
                        value={line.taxes} 
                        onChange={e => handleOrderLineChange(idx, 'taxes', Number(e.target.value))} 
                      />
                    </td>
                    <td className="p-2 text-right">
                      <input 
                        className="border border-gray-300 rounded px-2 py-1 text-xs w-16 text-right bg-gray-50" 
                        type="number" 
                        value={line.qty * line.unitPrice} 
                        readOnly 
                      />
                    </td>
                    <td className="p-2 text-center">
                      <button 
                        onClick={() => handleRemoveOrderLine(idx)} 
                        className="text-red-500 hover:text-red-700 transition-colors" 
                        title="Remove row"
                      >
                        <X size={14}/>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button 
              className="px-3 py-1.5 bg-green-700 text-white rounded hover:bg-green-800 text-xs font-semibold flex items-center gap-2 transition-colors" 
              onClick={handleAddOrderLine}
            >
              <Plus size={12}/> Add Row
            </button>
          </div>
        )}

        {tab === 'other' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* SALES */}
            <div className="bg-white rounded-xl shadow p-4 mb-2">
              <div className="font-semibold text-green-900 text-xs mb-2 border-b border-gray-100 pb-1">SALES</div>
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"><User size={14} className="mr-1" /> Salesperson</label>
              <select 
                className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs"
                value={form.salesperson}
                onChange={e => setForm(f => ({ ...f, salesperson: e.target.value }))}
              >
                <option value="">Select Salesperson</option>
                {salespersons.map(person => <option key={person.id} value={person.id}>{person.name || person.username || person.email || 'Unknown'}</option>)}
              </select>
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"><User size={14} className="mr-1" /> Sales Team</label>
              <select className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs" defaultValue="">
                <option value="">Select Sales Team</option>
                {salesTeams.map(team => <option key={team.id} value={team.id}>{team.name || team.username || team.email || 'Unknown'}</option>)}
              </select>
              <div className="flex items-center gap-4 mb-2">
                <span className="text-green-900 font-semibold text-xs flex items-center"><FileText size={14} className="mr-1" />Online confirmation</span>
                <label className="flex items-center text-xs font-normal"><input type="checkbox" className="mr-1"/>Signature</label>
                <label className="flex items-center text-xs font-normal"><input type="checkbox" className="mr-1"/>Payment</label>
              </div>
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"># Customer Reference</label>
              <input type="text" className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs" placeholder="Enter customer reference" />
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"><Tag size={14} className="mr-1" /> Tags</label>
              <input type="text" className="w-full border border-gray-300 rounded px-2 py-1 text-xs" placeholder="Enter tags" />
            </div>
            {/* DELIVERY */}
            <div className="bg-white rounded-xl shadow p-4 mb-2">
              <div className="font-semibold text-green-900 text-xs mb-2 border-b border-gray-100 pb-1">DELIVERY</div>
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"><FileText size={14} className="mr-1" /> Shipping Policy</label>
              <select className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs" defaultValue="">
                <option value="">Select Shipping Policy</option>
                {shippingPolicies.map(policy => <option key={policy.id} value={policy.id}>{policy.name || policy.username || policy.email || 'Unknown'}</option>)}
              </select>
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"><Calendar size={14} className="mr-1" /> Delivery Date</label>
              <input type="date" className="w-full border border-gray-300 rounded px-2 py-1 text-xs" placeholder="dd-mm-yyyy" />
            </div>
            {/* INVOICING AND PAYMENTS */}
            <div className="bg-white rounded-xl shadow p-4 mb-2">
              <div className="font-semibold text-green-900 text-xs mb-2 border-b border-gray-100 pb-1">INVOICING AND PAYMENTS</div>
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"><DollarSign size={14} className="mr-1" /> Analytic Account</label>
              <select className="w-full border border-gray-300 rounded px-2 py-1 text-xs" defaultValue="">
                <option value="">Select Analytic Account</option>
                {analyticAccounts.map(account => <option key={account.id} value={account.id}>{account.name || account.username || account.email || 'Unknown'}</option>)}
              </select>
            </div>
            {/* TRACKING */}
            <div className="bg-white rounded-xl shadow p-4 mb-2">
              <div className="font-semibold text-green-900 text-xs mb-2 border-b border-gray-100 pb-1">TRACKING</div>
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"><FileText size={14} className="mr-1" /> Source Document</label>
              <input type="text" className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs" placeholder="Enter source document" />
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"><FileText size={14} className="mr-1" /> Opportunity</label>
              <input type="text" className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs" placeholder="Enter opportunity" />
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"><Tag size={14} className="mr-1" /> Campaign</label>
              <select className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs" defaultValue="">
                <option value="">Select Campaign</option>
                {campaigns.map(campaign => <option key={campaign.id} value={campaign.id}>{campaign.name || campaign.username || campaign.email || 'Unknown'}</option>)}
              </select>
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"><Tag size={14} className="mr-1" /> Medium</label>
              <select className="w-full border border-gray-300 rounded px-2 py-1 mb-2 text-xs" defaultValue="">
                <option value="">Select Medium</option>
                {mediums.map(medium => <option key={medium.id} value={medium.id}>{medium.name || medium.username || medium.email || 'Unknown'}</option>)}
              </select>
              <label className="flex items-center text-green-900 font-semibold text-xs mb-1"><Tag size={14} className="mr-1" /> Source</label>
              <select className="w-full border border-gray-300 rounded px-2 py-1 text-xs" defaultValue="">
                <option value="">Select Source</option>
                {sources.map(source => <option key={source.id} value={source.id}>{source.name || source.username || source.email || 'Unknown'}</option>)}
              </select>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Placeholder for Info icon
function InfoIcon() {
  return (
    <svg className="inline-block" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10"/>
      <line x1="12" y1="16" x2="12" y2="12"/>
      <line x1="12" y1="8" x2="12" y2="8"/>
    </svg>
  );
}

export default SalesQuotationForm; 
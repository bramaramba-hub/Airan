// Dashboard Dummy Data for CRM Analytics
// This file contains comprehensive dummy data for various dashboard types

// Helper function to generate random data within a range
const randomBetween = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randomFloat = (min, max) => parseFloat((Math.random() * (max - min) + min).toFixed(2));

// Generate time series data for the last 12 months
const generateTimeSeriesData = (months = 12) => {
  const data = [];
  const today = new Date();
  
  for (let i = months - 1; i >= 0; i--) {
    const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
    data.push({
      month: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      date: date.toISOString().slice(0, 7),
      leads: randomBetween(80, 200),
      opportunities: randomBetween(40, 120),
      revenue: randomBetween(150000, 450000),
      closedDeals: randomBetween(15, 45),
      avgDealSize: randomBetween(8000, 25000),
      conversionRate: randomFloat(15, 35),
      salesCycle: randomBetween(25, 65)
    });
  }
  return data;
};

// Sales Team Data
export const salesTeamData = [
  {
    id: 1,
    name: "John Smith",
    email: "john.smith@company.com",
    avatar: "JS",
    quota: 500000,
    achieved: 450000,
    deals: 23,
    winRate: 78,
    avgDealSize: 19565,
    salesCycle: 42,
    activities: {
      calls: 156,
      emails: 234,
      meetings: 45
    }
  },
  {
    id: 2,
    name: "Sarah Johnson",
    email: "sarah.johnson@company.com",
    avatar: "SJ",
    quota: 450000,
    achieved: 380000,
    deals: 19,
    winRate: 68,
    avgDealSize: 20000,
    salesCycle: 38,
    activities: {
      calls: 142,
      emails: 198,
      meetings: 38
    }
  },
  {
    id: 3,
    name: "Mike Davis",
    email: "mike.davis@company.com",
    avatar: "MD",
    quota: 400000,
    achieved: 320000,
    deals: 16,
    winRate: 75,
    avgDealSize: 20000,
    salesCycle: 45,
    activities: {
      calls: 128,
      emails: 187,
      meetings: 32
    }
  },
  {
    id: 4,
    name: "Emily Wilson",
    email: "emily.wilson@company.com",
    avatar: "EW",
    quota: 350000,
    achieved: 295000,
    deals: 14,
    winRate: 71,
    winRate: 71,
    avgDealSize: 21071,
    salesCycle: 41,
    activities: {
      calls: 115,
      emails: 165,
      meetings: 28
    }
  },
  {
    id: 5,
    name: "David Brown",
    email: "david.brown@company.com",
    avatar: "DB",
    quota: 300000,
    achieved: 280000,
    deals: 12,
    winRate: 83,
    avgDealSize: 23333,
    salesCycle: 35,
    activities: {
      calls: 98,
      emails: 145,
      meetings: 25
    }
  }
];

// Pipeline Data by Stage
export const pipelineData = [
  {
    stage: "New",
    count: 45,
    value: 890000,
    color: "#3B82F6",
    conversionRate: 60,
    avgDealSize: 19778
  },
  {
    stage: "Qualified",
    count: 27,
    value: 1200000,
    color: "#10B981",
    conversionRate: 45,
    avgDealSize: 44444
  },
  {
    stage: "Proposed",
    count: 18,
    value: 680000,
    color: "#F59E0B",
    conversionRate: 67,
    avgDealSize: 37778
  },
  {
    stage: "Negotiation",
    count: 12,
    value: 450000,
    color: "#8B5CF6",
    conversionRate: 75,
    avgDealSize: 37500
  },
  {
    stage: "Won",
    count: 9,
    value: 320000,
    color: "#059669",
    conversionRate: 100,
    avgDealSize: 35556
  },
  {
    stage: "Lost",
    count: 15,
    value: 280000,
    color: "#DC2626",
    conversionRate: 0,
    avgDealSize: 18667
  }
];

// Lead Source Performance
export const leadSourceData = [
  {
    source: "Website",
    leads: 156,
    opportunities: 67,
    revenue: 890000,
    conversionRate: 43,
    costPerLead: 25,
    color: "#3B82F6"
  },
  {
    source: "Email Marketing",
    leads: 89,
    opportunities: 34,
    revenue: 450000,
    conversionRate: 38,
    costPerLead: 15,
    color: "#10B981"
  },
  {
    source: "Referrals",
    leads: 67,
    opportunities: 28,
    revenue: 380000,
    conversionRate: 42,
    costPerLead: 0,
    color: "#F59E0B"
  },
  {
    source: "Social Media",
    leads: 45,
    opportunities: 18,
    revenue: 240000,
    conversionRate: 40,
    costPerLead: 35,
    color: "#8B5CF6"
  },
  {
    source: "Trade Shows",
    leads: 34,
    opportunities: 12,
    revenue: 180000,
    conversionRate: 35,
    costPerLead: 150,
    color: "#EC4899"
  },
  {
    source: "Cold Calling",
    leads: 23,
    opportunities: 8,
    revenue: 120000,
    conversionRate: 35,
    costPerLead: 45,
    color: "#6B7280"
  }
];

// Industry Performance
export const industryData = [
  {
    industry: "Healthcare",
    deals: 25,
    revenue: 650000,
    avgDealSize: 26000,
    winRate: 72,
    color: "#3B82F6"
  },
  {
    industry: "Technology",
    deals: 22,
    revenue: 580000,
    avgDealSize: 26364,
    winRate: 68,
    color: "#10B981"
  },
  {
    industry: "Manufacturing",
    deals: 18,
    revenue: 420000,
    avgDealSize: 23333,
    winRate: 78,
    color: "#F59E0B"
  },
  {
    industry: "Financial Services",
    deals: 15,
    revenue: 380000,
    avgDealSize: 25333,
    winRate: 73,
    color: "#8B5CF6"
  },
  {
    industry: "Education",
    deals: 12,
    revenue: 280000,
    avgDealSize: 23333,
    winRate: 67,
    color: "#EC4899"
  },
  {
    industry: "Retail",
    deals: 8,
    revenue: 180000,
    avgDealSize: 22500,
    winRate: 75,
    color: "#6B7280"
  }
];

// Recent Activities
export const recentActivities = [
  {
    id: 1,
    type: "call",
    title: "Follow-up call with ABC Corp",
    description: "Discussed proposal details and next steps",
    user: "John Smith",
    date: "2024-01-15T10:30:00Z",
    status: "completed"
  },
  {
    id: 2,
    type: "meeting",
    title: "Product demo for XYZ Inc",
    description: "Demonstrated key features and pricing",
    user: "Sarah Johnson",
    date: "2024-01-15T14:00:00Z",
    status: "scheduled"
  },
  {
    id: 3,
    type: "email",
    title: "Proposal sent to DEF Ltd",
    description: "Sent detailed proposal with pricing",
    user: "Mike Davis",
    date: "2024-01-15T09:15:00Z",
    status: "completed"
  },
  {
    id: 4,
    type: "deal",
    title: "Deal won - GHI Solutions",
    description: "Closed $45,000 deal for enterprise package",
    user: "Emily Wilson",
    date: "2024-01-14T16:45:00Z",
    status: "completed"
  },
  {
    id: 5,
    type: "lead",
    title: "New lead from website",
    description: "Lead submitted contact form",
    user: "System",
    date: "2024-01-14T11:20:00Z",
    status: "new"
  }
];

// Top Deals
export const topDeals = [
  {
    id: 1,
    title: "Enterprise Solution - ABC Corp",
    value: 85000,
    stage: "Negotiation",
    probability: 85,
    expectedClose: "2024-02-15",
    owner: "John Smith",
    company: "ABC Corporation"
  },
  {
    id: 2,
    title: "Cloud Migration - XYZ Inc",
    value: 65000,
    stage: "Proposed",
    probability: 70,
    expectedClose: "2024-02-28",
    owner: "Sarah Johnson",
    company: "XYZ Industries"
  },
  {
    id: 3,
    title: "Digital Transformation - DEF Ltd",
    value: 55000,
    stage: "Qualified",
    probability: 60,
    expectedClose: "2024-03-15",
    owner: "Mike Davis",
    company: "DEF Limited"
  },
  {
    id: 4,
    title: "Analytics Platform - GHI Solutions",
    value: 45000,
    stage: "Won",
    probability: 100,
    expectedClose: "2024-01-30",
    owner: "Emily Wilson",
    company: "GHI Solutions"
  },
  {
    id: 5,
    title: "CRM Implementation - JKL Corp",
    value: 42000,
    stage: "Proposed",
    probability: 75,
    expectedClose: "2024-02-20",
    owner: "David Brown",
    company: "JKL Corporation"
  }
];

// Key Performance Indicators
export const kpiData = {
  totalRevenue: 2450000,
  totalPipeline: 3640000,
  winRate: 67,
  avgDealSize: 20500,
  salesCycle: 42,
  leadConversion: 38,
  quotaAttainment: 87,
  newLeads: 156,
  qualifiedLeads: 89,
  closedDeals: 23,
  activeDeals: 84
};

// Time Series Data
export const timeSeriesData = generateTimeSeriesData();

// Monthly Revenue Comparison
export const monthlyRevenueData = [
  { month: "Jan", current: 180000, previous: 165000 },
  { month: "Feb", current: 195000, previous: 178000 },
  { month: "Mar", current: 210000, previous: 192000 },
  { month: "Apr", current: 225000, previous: 205000 },
  { month: "May", current: 240000, previous: 218000 },
  { month: "Jun", current: 255000, previous: 230000 },
  { month: "Jul", current: 270000, previous: 242000 },
  { month: "Aug", current: 285000, previous: 255000 },
  { month: "Sep", current: 300000, previous: 268000 },
  { month: "Oct", current: 315000, previous: 280000 },
  { month: "Nov", current: 330000, previous: 292000 },
  { month: "Dec", current: 345000, previous: 305000 }
];

// Sales Activity Data
export const salesActivityData = [
  { day: "Mon", calls: 45, emails: 67, meetings: 12 },
  { day: "Tue", calls: 52, emails: 78, meetings: 15 },
  { day: "Wed", calls: 48, emails: 71, meetings: 13 },
  { day: "Thu", calls: 55, emails: 82, meetings: 16 },
  { day: "Fri", calls: 42, emails: 65, meetings: 11 },
  { day: "Sat", calls: 18, emails: 28, meetings: 4 },
  { day: "Sun", calls: 12, emails: 22, meetings: 2 }
];

// Geographic Performance
export const geographicData = [
  { region: "North America", revenue: 1200000, deals: 45, color: "#3B82F6" },
  { region: "Europe", revenue: 850000, deals: 32, color: "#10B981" },
  { region: "Asia Pacific", revenue: 650000, deals: 28, color: "#F59E0B" },
  { region: "Latin America", revenue: 350000, deals: 15, color: "#8B5CF6" },
  { region: "Middle East", revenue: 250000, deals: 12, color: "#EC4899" }
];

// Customer Satisfaction Data
export const customerSatisfactionData = [
  { rating: 5, count: 45, percentage: 45 },
  { rating: 4, count: 32, percentage: 32 },
  { rating: 3, count: 15, percentage: 15 },
  { rating: 2, count: 5, percentage: 5 },
  { rating: 1, count: 3, percentage: 3 }
];

export default {
  salesTeamData,
  pipelineData,
  leadSourceData,
  industryData,
  recentActivities,
  topDeals,
  kpiData,
  timeSeriesData,
  monthlyRevenueData,
  salesActivityData,
  geographicData,
  customerSatisfactionData
}; 
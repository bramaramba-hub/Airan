# CRM Dashboard System

A comprehensive dashboard system for the CRM module, providing business intelligence and analytics similar to leading CRM platforms like HubSpot, Salesforce, and Pipedrive.

## Overview

The dashboard system consists of three main dashboard types, each designed for different user roles and business needs:

1. **Executive Dashboard** - High-level business overview for C-level executives
2. **Sales Dashboard** - Pipeline management and team performance for sales managers
3. **Marketing Dashboard** - Lead generation and campaign analytics for marketing teams

## Features

### 🎯 Key Features
- **Real-time Analytics** - Live data visualization with interactive charts
- **Role-based Dashboards** - Tailored views for different user types
- **Responsive Design** - Works seamlessly on desktop, tablet, and mobile
- **Interactive Charts** - Built with Recharts for smooth interactions
- **Comprehensive Metrics** - KPI tracking, trends, and performance indicators
- **Export Capabilities** - Data export and reporting features

### 📊 Dashboard Types

#### Executive Dashboard
- **Revenue Overview** - Total revenue, pipeline value, and growth trends
- **Sales Performance** - Win rates, deal sizes, and conversion metrics
- **Team Performance** - Individual and team quota attainment
- **Business Metrics** - Key performance indicators and trends
- **Pipeline Analysis** - Deal funnel and stage distribution

#### Sales Dashboard
- **Pipeline Management** - Visual pipeline with drag-and-drop functionality
- **Team Performance** - Individual sales rep metrics and rankings
- **Activity Tracking** - Calls, emails, meetings, and task completion
- **Forecast Accuracy** - Sales forecasting and accuracy metrics
- **Deal Analytics** - Win/loss analysis and deal progression

#### Marketing Dashboard
- **Lead Generation** - Lead volume, quality, and conversion metrics
- **Campaign Performance** - ROI, cost per lead, and campaign effectiveness
- **Website Analytics** - Traffic sources, conversion rates, and engagement
- **Content Performance** - Content effectiveness and lead attribution
- **Marketing ROI** - Return on investment and cost analysis

## Components

### Core Components

#### `DashboardRouter`
Main navigation component that allows switching between different dashboard types.

```jsx
import { DashboardRouter } from './components/dashboards/DashboardRouter';

<DashboardRouter />
```

#### `ExecutiveDashboard`
Comprehensive executive view with high-level business metrics.

```jsx
import { ExecutiveDashboard } from './components/dashboards/ExecutiveDashboard';

<ExecutiveDashboard />
```

#### `SalesDashboard`
Sales-focused dashboard with pipeline and team performance metrics.

```jsx
import { SalesDashboard } from './components/dashboards/SalesDashboard';

<SalesDashboard />
```

#### `MarketingDashboard`
Marketing analytics dashboard with lead generation and campaign metrics.

```jsx
import { MarketingDashboard } from './components/dashboards/MarketingDashboard';

<MarketingDashboard />
```

### Chart Components

#### `KPICard`
Displays key performance indicators with trends and icons.

```jsx
import { KPICard } from './components/dashboards/ChartComponents';

<KPICard
  title="Total Revenue"
  value={2450000}
  change={12.5}
  changeType="currency"
  icon={DollarSign}
  color="green"
/>
```

#### `LineChartComponent`
Interactive line charts for trend visualization.

```jsx
import { LineChartComponent } from './components/dashboards/ChartComponents';

<LineChartComponent
  data={timeSeriesData}
  xKey="month"
  yKey="revenue"
  title="Revenue Trend"
  color="#10B981"
  height={350}
/>
```

#### `BarChartComponent`
Bar charts for comparing data across categories.

```jsx
import { BarChartComponent } from './components/dashboards/ChartComponents';

<BarChartComponent
  data={leadSourceData}
  xKey="source"
  yKey="revenue"
  title="Revenue by Source"
  color="#8B5CF6"
  height={350}
/>
```

#### `PieChartComponent`
Pie charts for showing data distribution.

```jsx
import { PieChartComponent } from './components/dashboards/ChartComponents';

<PieChartComponent
  data={pipelineData}
  dataKey="value"
  nameKey="stage"
  title="Pipeline Distribution"
  height={350}
/>
```

#### `DataTable`
Responsive data tables with sorting and filtering.

```jsx
import { DataTable } from './components/dashboards/ChartComponents';

<DataTable
  data={topDeals}
  columns={dealColumns}
  title="Top Deals"
/>
```

## Data Structure

### Dummy Data
The system includes comprehensive dummy data for testing and development:

- **Sales Team Data** - Individual performance metrics
- **Pipeline Data** - Deal stages and values
- **Lead Source Data** - Marketing attribution
- **Industry Data** - Business vertical performance
- **Time Series Data** - Historical trends
- **Activity Data** - Sales activities and tasks

### Data Format
All data follows a consistent structure for easy integration:

```javascript
// Example data structure
{
  id: 1,
  name: "John Smith",
  quota: 500000,
  achieved: 450000,
  deals: 23,
  winRate: 78,
  avgDealSize: 19565,
  salesCycle: 42
}
```

## Usage

### Basic Implementation

```jsx
import React from 'react';
import { DashboardRouter } from './components/dashboards/DashboardRouter';

function App() {
  return (
    <div className="App">
      <DashboardRouter />
    </div>
  );
}
```

### Custom Dashboard

```jsx
import React from 'react';
import { ExecutiveDashboard } from './components/dashboards/ExecutiveDashboard';

function CustomDashboard() {
  return (
    <div className="custom-dashboard">
      <ExecutiveDashboard />
    </div>
  );
}
```

### Individual Components

```jsx
import React from 'react';
import { KPICard, LineChartComponent } from './components/dashboards/ChartComponents';

function CustomView() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <KPICard
        title="Custom Metric"
        value={1000000}
        change={15}
        changeType="currency"
        icon={DollarSign}
        color="blue"
      />
      <LineChartComponent
        data={customData}
        xKey="date"
        yKey="value"
        title="Custom Chart"
        color="#3B82F6"
        height={300}
      />
    </div>
  );
}
```

## Integration with Backend

### API Endpoints
The dashboard system is designed to work with the existing CRM API endpoints:

- `/api/crm/leads/` - Lead and opportunity data
- `/api/crm/sale_orders/` - Sales order and quotation data
- `/api/crm/partners/` - Customer and partner data
- `/api/crm/lookups/` - Dropdown and reference data

### Data Fetching
Replace dummy data with real API calls:

```jsx
import { useState, useEffect } from 'react';

function DashboardWithRealData() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('/api/crm/leads/');
        const result = await response.json();
        setData(result);
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) return <div>Loading...</div>;

  return <ExecutiveDashboard data={data} />;
}
```

## Customization

### Styling
The dashboards use Tailwind CSS for styling. Customize colors and themes:

```css
/* Custom color scheme */
.dashboard-primary {
  @apply bg-blue-600 text-white;
}

.dashboard-secondary {
  @apply bg-gray-100 text-gray-800;
}
```

### Chart Colors
Modify chart colors in the ChartComponents:

```jsx
const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#6B7280'];
```

### Layout
Adjust grid layouts and spacing:

```jsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
  {/* Dashboard components */}
</div>
```

## Performance

### Optimization Tips
- Use React.memo for chart components
- Implement data caching for API calls
- Lazy load dashboard components
- Optimize chart rendering with proper data structures

### Best Practices
- Keep data transformations minimal
- Use proper loading states
- Implement error boundaries
- Monitor chart performance with large datasets

## Future Enhancements

### Planned Features
- **Real-time Updates** - WebSocket integration for live data
- **Custom Dashboards** - User-configurable dashboard layouts
- **Advanced Filtering** - Date ranges, segments, and custom filters
- **Export Functionality** - PDF and Excel export capabilities
- **Mobile Optimization** - Enhanced mobile experience
- **Drill-down Capabilities** - Click-through to detailed views

### Integration Opportunities
- **Email Marketing** - Campaign performance integration
- **Customer Support** - Support ticket analytics
- **Financial Data** - Revenue and cost analysis
- **External APIs** - Third-party data integration

## Support

For questions or issues with the dashboard system:

1. Check the component documentation
2. Review the data structure examples
3. Test with dummy data first
4. Ensure all dependencies are installed

## Dependencies

The dashboard system requires the following dependencies (already included in package.json):

- `recharts` - Chart library
- `lucide-react` - Icons
- `tailwindcss` - Styling
- `react` - React framework

## License

This dashboard system is part of the Cortex ERP CRM module and follows the same licensing terms. 
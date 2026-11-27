import React from 'react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell, 
  Legend, 
  CartesianGrid
} from 'recharts';

const DashboardCharts = ({ categoryStats, summary }) => {
  // Chart Colors System
  const COLORS = ['#0d6efd', '#fd7e14', '#198754', '#0dcaf0', '#6f42c1', '#adb5bd'];

  // Prepare Category Stats Data
  const barChartData = categoryStats.map((item, idx) => ({
    name: item.category,
    count: item.count,
    color: COLORS[idx % COLORS.length]
  }));

  // Prepare Active vs Expired Pie Chart Data
  const pieChartData = [
    { name: 'Active Notices', value: summary.activeNotices || 0, color: '#0d6efd' },
    { name: 'Expired Notices', value: summary.expiredNotices || 0, color: '#dc3545' }
  ].filter(item => item.value > 0);

  // Fallback if data is empty
  const hasCategoryData = barChartData.some(d => d.count > 0);
  const hasPieData = pieChartData.length > 0;

  return (
    <div className="row g-4 mb-4">
      {/* Category Chart */}
      <div className="col-12 col-xl-8">
        <div className="card border-0 rounded-4 shadow-sm p-4 bg-white">
          <h5 className="fw-bold mb-3 text-dark">Active Announcements by Category</h5>
          <p className="text-secondary small mb-4">Notice counts distributed across college departments</p>
          
          <div style={{ width: '100%', height: '300px' }}>
            {hasCategoryData ? (
              <ResponsiveContainer>
                <BarChart data={barChartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis dataKey="name" stroke="#6c757d" fontSize={12} tickLine={false} />
                  <YAxis stroke="#6c757d" fontSize={12} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ background: '#212529', color: '#fff', borderRadius: '8px', border: 'none' }} 
                    labelStyle={{ fontWeight: 'bold' }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={50}>
                    {barChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="d-flex align-items-center justify-content-center h-100 text-muted border border-dashed rounded-3">
                No active notice data available for charting.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Expiry Distribution Pie Chart */}
      <div className="col-12 col-xl-4">
        <div className="card border-0 rounded-4 shadow-sm p-4 bg-white h-100">
          <h5 className="fw-bold mb-3 text-dark">Notice Expiry Ratios</h5>
          <p className="text-secondary small mb-4">Share of currently active vs. expired boards</p>

          <div style={{ width: '100%', height: '220px' }} className="d-flex align-items-center justify-content-center">
            {hasPieData ? (
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#212529', color: '#fff', borderRadius: '8px', border: 'none' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="d-flex align-items-center justify-content-center w-100 h-100 text-muted border border-dashed rounded-3">
                No notices published yet.
              </div>
            )}
          </div>

          {/* Custom Legends */}
          {hasPieData && (
            <div className="d-flex justify-content-around mt-3 flex-wrap">
              {pieChartData.map((item, idx) => (
                <div key={idx} className="d-flex align-items-center gap-2">
                  <span className="d-inline-block rounded-circle" style={{ width: '12px', height: '12px', backgroundColor: item.color }}></span>
                  <span className="small text-secondary fw-medium">{item.name} ({item.value})</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardCharts;

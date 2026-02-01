
import React, { useState, useCallback, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import DataGrid from './components/DataGrid';
import ChartWidget from './components/ChartWidget';
import { SheetData, RangeSelection, Insight, ChartRecommendation, DashboardState } from './types';
import { parseCSV } from './utils/csvParser';
import { analyzeData } from './services/geminiService';

const App: React.FC = () => {
  const [state, setState] = useState<DashboardState>({
    sheets: [],
    activeSheetIndex: -1,
    selection: null,
    insights: [],
    recommendations: [],
    isLoading: false,
  });

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const { headers, rows } = parseCSV(text);
      const newSheet: SheetData = {
        name: file.name.replace('.csv', ''),
        headers,
        rows,
      };

      setState(prev => ({
        ...prev,
        sheets: [...prev.sheets, newSheet],
        activeSheetIndex: prev.sheets.length,
      }));
    };
    reader.readAsText(file);
  };

  const handleConnectUrl = async (url: string) => {
    setIsConnecting(true);
    try {
      let exportUrl = url;

      // Detect if it's a standard Google Sheets URL and transform it
      if (url.includes('docs.google.com/spreadsheets/d/')) {
        if (url.includes('/pub?')) {
          // Already a "Published to web" URL
          if (!url.includes('output=csv')) {
             exportUrl = url.replace(/output=[^&]+/, 'output=csv');
             if (!exportUrl.includes('output=csv')) exportUrl += '&output=csv';
          }
        } else {
          // Standard edit URL: https://docs.google.com/spreadsheets/d/[ID]/edit#gid=[GID]
          const spreadsheetIdMatch = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
          const gidMatch = url.match(/[#&]gid=([0-9]+)/) || url.match(/gid=([0-9]+)/);
          
          if (!spreadsheetIdMatch) {
            throw new Error("Could not extract Spreadsheet ID. Please check the URL format.");
          }

          const spreadsheetId = spreadsheetIdMatch[1];
          const gid = gidMatch ? gidMatch[1] : '0';
          
          // Using the Visualization API endpoint which is often more CORS-friendly for public sheets
          exportUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&gid=${gid}`;
        }
      }

      console.log("Fetching from:", exportUrl);
      
      const response = await fetch(exportUrl, {
        method: 'GET',
        mode: 'cors', // Explicitly request CORS
        credentials: 'omit' // Do not send cookies (helps avoid redirect-to-login issues)
      });
      
      if (!response.ok) {
        throw new Error(`Connection failed: ${response.status} ${response.statusText}`);
      }
      
      const csvText = await response.text();
      
      // Basic check if we got actual CSV data or an HTML login page
      if (csvText.trim().startsWith('<!DOCTYPE html>') || csvText.includes('google-signin')) {
        throw new Error("The spreadsheet is private. Go to 'File > Share > Publish to the web', select 'CSV', and use that link.");
      }

      const { headers, rows } = parseCSV(csvText);

      if (headers.length === 0) {
        throw new Error("No data found in this spreadsheet.");
      }

      const newSheet: SheetData = {
        name: `Sync Sheet ${state.sheets.length + 1}`,
        headers,
        rows,
      };

      setState(prev => ({
        ...prev,
        sheets: [...prev.sheets, newSheet],
        activeSheetIndex: prev.sheets.length,
      }));
    } catch (error) {
      console.error("Connection error detail:", error);
      let message = "Failed to fetch data.";
      if (error instanceof Error) {
        if (error.message === 'Failed to fetch') {
          message = "Network error or CORS block. Most reliable fix: In Google Sheets, go to 'File' > 'Share' > 'Publish to the web', choose 'CSV', and use that specific link here.";
        } else {
          message = error.message;
        }
      }
      alert(message);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleSelectionChange = useCallback((selection: RangeSelection) => {
    setState(prev => ({ ...prev, selection }));
  }, []);

  const triggerAnalysis = async () => {
    if (state.activeSheetIndex === -1) return;
    
    setState(prev => ({ ...prev, isLoading: true }));
    const activeSheet = state.sheets[state.activeSheetIndex];
    
    let dataToAnalyze = activeSheet.rows;
    if (state.selection) {
      dataToAnalyze = activeSheet.rows.slice(state.selection.startRow, state.selection.endRow + 1);
    }

    const result = await analyzeData(dataToAnalyze, activeSheet.headers);
    
    setState(prev => ({
      ...prev,
      insights: result.insights,
      recommendations: result.charts,
      isLoading: false
    }));
  };

  useEffect(() => {
    if (state.activeSheetIndex !== -1) {
      setState(prev => ({ ...prev, insights: [], recommendations: [], selection: null }));
    }
  }, [state.activeSheetIndex]);

  const activeSheet = state.sheets[state.activeSheetIndex];

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50">
      {isSidebarOpen && (
        <Sidebar 
          sheets={state.sheets} 
          activeSheetIndex={state.activeSheetIndex}
          onSheetSelect={(index) => setState(prev => ({ ...prev, activeSheetIndex: index }))}
          onFileUpload={handleFileUpload}
          onConnectUrl={handleConnectUrl}
          isConnecting={isConnecting}
        />
      )}

      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors"
            >
              <i className={`fas ${isSidebarOpen ? 'fa-indent' : 'fa-outdent'}`}></i>
            </button>
            <div>
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                {activeSheet ? activeSheet.name : "Dashboard Overview"}
                {activeSheet && <span className="text-[10px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded uppercase tracking-tighter">Live</span>}
              </h2>
              {state.selection && (
                <p className="text-[10px] text-indigo-600 font-bold uppercase tracking-wide">
                  Selection: Rows {state.selection.startRow + 1} - {state.selection.endRow + 1}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={triggerAnalysis}
              disabled={state.activeSheetIndex === -1 || state.isLoading}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold transition-all ${
                state.isLoading 
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md shadow-indigo-100'
              }`}
            >
              {state.isLoading ? (
                <>
                  <i className="fas fa-spinner fa-spin"></i>
                  Syncing AI...
                </>
              ) : (
                <>
                  <i className="fas fa-sparkles text-amber-300"></i>
                  Generate AI Dashboard
                </>
              )}
            </button>
            <div className="w-px h-6 bg-slate-200 mx-1"></div>
            <div className="flex items-center gap-1">
               <button className="p-2 text-slate-400 hover:text-indigo-600 transition-colors" title="Download Report">
                <i className="fas fa-file-export"></i>
              </button>
              <button className="p-2 text-slate-400 hover:text-indigo-600 transition-colors" title="Settings">
                <i className="fas fa-sliders"></i>
              </button>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
          <div className="max-w-7xl mx-auto space-y-6">
            
            {state.insights.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-in fade-in slide-in-from-top-4 duration-500">
                {state.insights.map((insight, idx) => (
                  <div key={idx} className={`p-4 rounded-xl border-l-4 shadow-sm bg-white flex gap-4 ${
                    insight.type === 'warning' ? 'border-amber-500' :
                    insight.type === 'success' ? 'border-emerald-500' :
                    'border-indigo-500'
                  }`}>
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      insight.type === 'warning' ? 'bg-amber-50 text-amber-600' :
                      insight.type === 'success' ? 'bg-emerald-50 text-emerald-600' :
                      'bg-indigo-50 text-indigo-600'
                    }`}>
                      <i className={`fas ${
                        insight.type === 'warning' ? 'fa-triangle-exclamation' :
                        insight.type === 'success' ? 'fa-circle-check' :
                        'fa-lightbulb'
                      }`}></i>
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-800">{insight.title}</h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{insight.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 flex flex-col h-[550px]">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <i className="fas fa-database text-indigo-400"></i>
                    Spreadsheet Viewer
                  </h3>
                  {activeSheet && (
                    <div className="flex items-center gap-4">
                      <span className="text-[11px] font-medium text-slate-500 bg-slate-200 px-2 py-0.5 rounded-full">{activeSheet.rows.length} rows</span>
                      <span className="text-[11px] font-medium text-slate-500 bg-slate-200 px-2 py-0.5 rounded-full">{activeSheet.headers.length} cols</span>
                    </div>
                  )}
                </div>
                <DataGrid 
                  sheet={activeSheet} 
                  selection={state.selection}
                  onSelectionChange={handleSelectionChange}
                />
              </div>

              <div className="space-y-6">
                <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <i className="fas fa-chart-line text-indigo-400"></i>
                  AI Visualization
                </h3>
                {state.recommendations.length > 0 ? (
                  <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-700">
                    {state.recommendations.map((rec, idx) => (
                      <ChartWidget key={idx} recommendation={rec} />
                    ))}
                  </div>
                ) : (
                  <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center flex flex-col items-center justify-center text-slate-400 shadow-sm min-h-[400px]">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                       <i className="fas fa-robot text-2xl opacity-20"></i>
                    </div>
                    <h4 className="text-slate-800 font-bold text-sm mb-1">Intelligence Idle</h4>
                    <p className="text-xs max-w-[200px] leading-relaxed">Select a sheet and click "Generate" to see patterns and charts.</p>
                  </div>
                )}
              </div>
            </div>

            {state.sheets.length === 0 && (
              <div className="bg-slate-900 rounded-3xl p-12 text-white shadow-2xl relative overflow-hidden mt-12 border border-slate-800">
                <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
                  <div>
                    <span className="inline-block px-3 py-1 bg-indigo-500/20 text-indigo-400 rounded-full text-[10px] font-bold uppercase tracking-widest mb-4 border border-indigo-500/30">Next-Gen Analytics</span>
                    <h2 className="text-4xl font-extrabold mb-4 leading-tight">Your spreadsheets, <span className="text-indigo-400 underline decoration-indigo-500/30">intelligent</span>.</h2>
                    <p className="text-slate-400 text-lg mb-8 leading-relaxed font-light">
                      Stop building dashboards manually. Connect your data and let Gemini AI create dynamic visualizations and summaries for you.
                    </p>
                    <div className="flex gap-4 items-center">
                       <div className="flex -space-x-2">
                          {[1,2,3].map(i => (
                            <div key={i} className="inline-block h-8 w-8 rounded-full ring-2 ring-slate-900 bg-slate-700 border border-slate-600 flex items-center justify-center text-[8px]">USER</div>
                          ))}
                        </div>
                        <p className="text-xs text-slate-500">Highly rated by 1,000+ teams</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { icon: 'fa-cloud-arrow-down', title: 'Live Sync', desc: 'Direct URL fetch' },
                      { icon: 'fa-wand-magic', title: 'Auto-Charts', desc: 'Instant plotting' },
                      { icon: 'fa-magnifying-glass-chart', title: 'Anomalies', desc: 'Smart detection' },
                      { icon: 'fa-lock', title: 'Secure', desc: 'Browser-only' }
                    ].map((feature, i) => (
                      <div key={i} className="bg-white/5 backdrop-blur-md p-5 rounded-2xl border border-white/10 hover:border-indigo-500/50 transition-all group cursor-default">
                        <i className={`fas ${feature.icon} text-xl mb-3 text-indigo-400 group-hover:scale-110 transition-transform`}></i>
                        <h4 className="font-bold text-sm mb-1">{feature.title}</h4>
                        <p className="text-[10px] text-slate-500">{feature.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="absolute -top-24 -right-24 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl"></div>
                <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-violet-500/10 rounded-full blur-3xl"></div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;

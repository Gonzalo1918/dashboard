
import React, { useState } from 'react';
import { SheetData } from '../types';

interface SidebarProps {
  sheets: SheetData[];
  activeSheetIndex: number;
  onSheetSelect: (index: number) => void;
  onFileUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onConnectUrl: (url: string) => Promise<void>;
  isConnecting: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  sheets, 
  activeSheetIndex, 
  onSheetSelect, 
  onFileUpload, 
  onConnectUrl,
  isConnecting 
}) => {
  const [url, setUrl] = useState('');

  const handleConnect = async () => {
    if (!url.trim()) return;
    await onConnectUrl(url);
    setUrl('');
  };

  return (
    <div className="w-72 h-full bg-slate-900 text-white flex flex-col border-r border-slate-800 shrink-0">
      <div className="p-6">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <i className="fas fa-table-list text-indigo-400"></i>
          SheetMind
        </h1>
        <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-semibold">AI Dashboard</p>
      </div>

      <div className="flex-1 px-4 py-2 overflow-y-auto">
        {/* Google Sheets Connection */}
        <div className="mb-8">
          <label className="text-xs font-bold text-slate-500 uppercase block mb-3">Connect Live Source</label>
          <div className="space-y-2">
            <div className="relative">
              <input
                type="text"
                placeholder="Google Sheets URL..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg py-2 pl-3 pr-10 text-xs focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
              />
              <div className="absolute right-3 top-2.5 text-slate-500">
                <i className="fab fa-google-drive"></i>
              </div>
            </div>
            <button
              onClick={handleConnect}
              disabled={isConnecting || !url}
              className={`w-full py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                isConnecting 
                  ? 'bg-slate-700 text-slate-500 cursor-not-allowed' 
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-900/20'
              }`}
            >
              {isConnecting ? (
                <i className="fas fa-spinner fa-spin"></i>
              ) : (
                <i className="fas fa-link"></i>
              )}
              {isConnecting ? 'Connecting...' : 'Connect Sheet'}
            </button>
            <div className="p-2 bg-slate-800/40 rounded border border-slate-700/50 mt-2">
               <p className="text-[10px] text-slate-400 leading-tight">
                <i className="fas fa-circle-info text-indigo-400 mr-1"></i>
                For better results, go to <b>File > Share > Publish to the web</b>, choose <b>CSV</b> format, and paste that link here.
              </p>
            </div>
          </div>
        </div>

        <div className="mb-8">
          <label className="text-xs font-bold text-slate-500 uppercase block mb-3">Local Import</label>
          <div className="relative">
            <input
              type="file"
              accept=".csv"
              onChange={onFileUpload}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="bg-slate-800 border border-slate-700 rounded-lg p-3 text-center hover:bg-slate-750 transition-colors cursor-pointer group">
              <i className="fas fa-file-upload mb-2 text-slate-400 group-hover:text-indigo-400 transition-colors"></i>
              <p className="text-[11px] text-slate-300">Click to upload CSV</p>
            </div>
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-500 uppercase block mb-3">Your Sheets</label>
          <div className="space-y-1">
            {sheets.length === 0 ? (
              <div className="p-4 bg-slate-800/30 rounded-lg border border-dashed border-slate-700 text-center">
                <p className="text-[11px] text-slate-600 italic">No sheets available.</p>
              </div>
            ) : (
              sheets.map((sheet, idx) => (
                <button
                  key={idx}
                  onClick={() => onSheetSelect(idx)}
                  className={`w-full text-left px-3 py-2.5 rounded-md text-sm transition-all flex items-center gap-3 group ${
                    activeSheetIndex === idx
                      ? 'bg-indigo-600 text-white font-medium'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <div className={`w-2 h-2 rounded-full ${activeSheetIndex === idx ? 'bg-white' : 'bg-slate-700'}`}></div>
                  <span className="truncate flex-1">{sheet.name}</span>
                  <i className="fas fa-chevron-right text-[10px] opacity-0 group-hover:opacity-100 transition-opacity"></i>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="p-4 bg-slate-800/50 border-t border-slate-700">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-xs font-bold shadow-lg">
            JD
          </div>
          <div>
            <p className="text-sm font-medium">Workspace Admin</p>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <p className="text-[10px] text-slate-400">Live Connection</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;

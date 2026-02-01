
import React from 'react';
import { SheetData, RangeSelection } from '../types';

interface DataGridProps {
  sheet: SheetData | undefined;
  selection: RangeSelection | null;
  onSelectionChange: (selection: RangeSelection) => void;
}

const DataGrid: React.FC<DataGridProps> = ({ sheet, selection, onSelectionChange }) => {
  if (!sheet) return (
    <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8">
      <i className="fas fa-table text-5xl mb-4 opacity-20"></i>
      <p>Select or upload a spreadsheet to view data</p>
    </div>
  );

  const handleCellClick = (row: number, col: number) => {
    onSelectionChange({
      sheetName: sheet.name,
      startRow: row,
      endRow: Math.min(row + 20, sheet.rows.length),
      startCol: 0,
      endCol: sheet.headers.length - 1
    });
  };

  return (
    <div className="flex-1 overflow-auto bg-white border border-slate-200 rounded-xl shadow-sm">
      <table className="w-full text-left text-sm border-collapse min-w-max">
        <thead className="sticky top-0 z-10">
          <tr className="bg-slate-50 border-b border-slate-200">
            <th className="p-2 w-10 text-center border-r border-slate-200 text-slate-400 font-normal">#</th>
            {sheet.headers.map((header, idx) => (
              <th key={idx} className="p-3 font-semibold text-slate-700 bg-slate-50 border-r border-slate-200">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sheet.rows.map((row, rowIdx) => (
            <tr 
              key={rowIdx} 
              className={`hover:bg-indigo-50/50 transition-colors border-b border-slate-100 ${
                selection && rowIdx >= selection.startRow && rowIdx <= selection.endRow ? 'bg-indigo-50/30' : ''
              }`}
            >
              <td className="p-2 text-center border-r border-slate-200 text-slate-400 bg-slate-50/50 text-[10px]">
                {rowIdx + 1}
              </td>
              {row.map((cell, colIdx) => (
                <td 
                  key={colIdx} 
                  className="p-3 border-r border-slate-100 truncate max-w-[200px]"
                  onClick={() => handleCellClick(rowIdx, colIdx)}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default DataGrid;

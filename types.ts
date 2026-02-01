
export interface SheetData {
  name: string;
  headers: string[];
  rows: any[][];
}

export interface RangeSelection {
  sheetName: string;
  startRow: number;
  endRow: number;
  startCol: number;
  endCol: number;
}

export interface Insight {
  title: string;
  description: string;
  type: 'info' | 'warning' | 'success';
}

export interface ChartRecommendation {
  type: 'bar' | 'line' | 'pie' | 'area';
  title: string;
  xAxis: string;
  yAxis: string;
  data: any[];
}

export interface DashboardState {
  sheets: SheetData[];
  activeSheetIndex: number;
  selection: RangeSelection | null;
  insights: Insight[];
  recommendations: ChartRecommendation[];
  isLoading: boolean;
}


'use client';

import React, { useState, useMemo, useEffect, useCallback, Fragment } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { 
  History, 
  TrendingUp, 
  LineChart as LineChartIcon,
  Loader2,
  RefreshCw,
  ArrowRightLeft,
  ArrowUpRight,
  ArrowDownRight,
  Settings2,
  HelpCircle,
  AlertCircle,
  FilterX,
  CheckCircle2,
  Search as SearchIcon,
  LayoutList,
  Car,
  Check,
  ChevronsUpDown,
  CalendarDays,
  Trophy,
  Percent,
  Calculator,
  Download,
  ChevronDown,
  Printer,
  FileSpreadsheet,
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Line, LineChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from '@/components/ui/label';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { fetchCsvData } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const DEFAULT_SHEETS = {
  fuel: 'https://docs.google.com/spreadsheets/d/1G4JrUI2P9KhOG-x6ErE_oDUSadh6_MNzvWpZ3YSibOE/edit?pli=1&gid=898869939#gid=898869939',
  vehicle_master: 'https://docs.google.com/spreadsheets/d/1G4JrUI2P9KhOG-x6ErE_oDUSadh6_MNzvWpZ3YSibOE/edit?gid=1504080737',
  electricity: 'https://docs.google.com/spreadsheets/d/19oe9VB9MKXn0QSAYxwqzp1LYw9nLX_OQgc9c1QMU7ro/edit?gid=1842542183#gid=1842542183',
  electricity_ledger: 'https://docs.google.com/spreadsheets/d/19oe9VB9MKXn0QSAYxwqzp1LYw9nLX_OQgc9c1QMU7ro/edit?gid=1461192828#gid=1461192828',
  water_matrix: 'https://docs.google.com/spreadsheets/d/137fHdicDr8RVJLxELveNf_GIQtyZMQssWLViO09iZO0/edit?gid=1106305648#gid=1106305648',
  water_logs: 'https://docs.google.com/spreadsheets/d/137fHdicDr8RVJLxELveNf_GIQtyZMQssWLViO09iZO0/edit?gid=0#gid=0',
};

const MONTHS_ORDER = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
const S1_MONTHS = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE"];
const S2_MONTHS = ["JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];

const exportToCsv = (rows: any[][], headers: string[], filename: string) => {
  const content = [
    headers.join(','),
    ...rows.map(row => row.map(val => `"${String(val ?? '').replace(/"/g, '""')}"`).join(','))
  ].join('\n');

  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const TrendComparison = ({ data, unit }: { data: { month: string, amount: number }[], unit: string }) => {
  const [monthA, setMonthA] = useState('JANUARY');
  const [monthB, setMonthB] = useState('FEBRUARY');

  const getMonthVal = (mName: string) => {
    const entry = data.find(d => d.month === mName.substring(0, 3));
    return entry ? entry.amount : 0;
  };

  const valA = getMonthVal(monthA);
  const valB = getMonthVal(monthB);
  
  const percentChange = useMemo(() => {
    if (valA === 0) return valB > 0 ? 100 : 0;
    return ((valB - valA) / valA) * 100;
  }, [valA, valB]);

  return (
    <Card className="bg-[#1e293b]/30 border-[#334155] print:border-[#1e293b] print:shadow-none">
      <CardHeader className="pb-4">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <ArrowRightLeft className="h-4 w-4 text-blue-400" /> Comparison
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-4 print:hidden">
          <div className="space-y-1">
            <Label className="text-[10px] text-muted-foreground uppercase font-bold">Month A</Label>
            <Select value={monthA} onValueChange={setMonthA}>
              <SelectTrigger className="h-8 bg-[#0f172a] border-[#334155] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONTHS_ORDER.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] text-muted-foreground uppercase font-bold">Month B</Label>
            <Select value={monthB} onValueChange={setMonthB}>
              <SelectTrigger className="h-8 bg-[#0f172a] border-[#334155] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONTHS_ORDER.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="bg-[#0f172a] rounded-lg p-6 border border-[#334155] flex flex-col items-center justify-center text-center">
          <span className="text-[10px] text-muted-foreground uppercase font-bold mb-2">Change ({monthA} vs {monthB})</span>
          <div className={cn(
            "flex items-center gap-2 text-2xl font-bold",
            percentChange > 0 ? "text-red-500" : percentChange < 0 ? "text-green-500" : "text-gray-400"
          )}>
            {percentChange > 0 ? <ArrowUpRight className="h-6 w-6" /> : percentChange < 0 ? <ArrowDownRight className="h-6 w-6" /> : null}
            {Math.abs(percentChange).toFixed(1)}%
          </div>
          <p className="text-[10px] text-muted-foreground mt-1">
            Difference: {(valB - valA).toLocaleString(undefined, { minimumFractionDigits: 2 })} {unit}
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default function ConsumptionPage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('fuel');
  const [selectedParent, setSelectedParent] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedSemester, setSelectedSemester] = useState<string>('all');
  
  const [records, setRecords] = useState<Record<string, any[]>>({
    fuel: [],
    electricity: [],
    water_matrix: [],
    water_logs: [],
    electricity_ledger: [],
    vehicle_master: []
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  
  const [sheetUrls, setSheetUrls] = useState({
    fuel: typeof window !== 'undefined' ? localStorage.getItem('consumption_url_fuel') || DEFAULT_SHEETS.fuel : DEFAULT_SHEETS.fuel,
    vehicle_master: typeof window !== 'undefined' ? localStorage.getItem('consumption_url_vehicle_master') || DEFAULT_SHEETS.vehicle_master : DEFAULT_SHEETS.vehicle_master,
    electricity: typeof window !== 'undefined' ? localStorage.getItem('consumption_url_electricity') || DEFAULT_SHEETS.electricity : DEFAULT_SHEETS.electricity,
    electricity_ledger: typeof window !== 'undefined' ? localStorage.getItem('consumption_url_electricity_ledger') || DEFAULT_SHEETS.electricity_ledger : DEFAULT_SHEETS.electricity_ledger,
    water_matrix: DEFAULT_SHEETS.water_matrix,
    water_logs: DEFAULT_SHEETS.water_logs,
  });

  const getExportUrl = useCallback((rawUrl: string) => {
    if (!rawUrl || typeof rawUrl !== 'string' || rawUrl.trim() === '') return null;
    try {
      const spreadsheetIdMatch = rawUrl.match(/\/d\/([a-zA-Z0-9-_]+)/);
      const gidMatch = rawUrl.match(/gid=([0-9]+)/);
      if (!spreadsheetIdMatch) return null;
      return `https://docs.google.com/spreadsheets/d/${spreadsheetIdMatch[1]}/export?format=csv&gid=${gidMatch ? gidMatch[1] : '0'}`;
    } catch (e) { return null; }
  }, []);

  const splitRow = (row: string) => {
    const result = [];
    let cell = '';
    let inQuotes = false;
    for (let i = 0; i < row.length; i++) {
      const char = row[i];
      if (char === '"') inQuotes = !inQuotes;
      else if (char === ',' && !inQuotes) { result.push(cell.trim().replace(/^"|"$/g, '')); cell = ''; }
      else cell += char;
    }
    result.push(cell.trim().replace(/^"|"$/g, ''));
    return result;
  };

  const parseNumber = (v: string) => {
    if (!v || v === '-' || v === 'n/a' || v === '.' || v.trim() === '') return 0;
    const cleaned = v.replace(/[₱,$\s]/g, '');
    const parsed = parseFloat(cleaned);
    return isNaN(parsed) ? 0 : parsed;
  };

  const parseRecords = useCallback((csvText: string, type: string): any[] => {
    const lines = csvText.split(/\r?\n/).filter(l => l.trim() !== '');
    const results: any[] = [];

    let headerRowIdx = -1;
    let dataStartRowIdx = -1;
    let monthsDataColIndex = -1;
    
    for (let i = 0; i < Math.min(lines.length, 50); i++) {
      const row = splitRow(lines[i]);
      const upperRow = row.map(c => c.toUpperCase());
      const foundIdx = upperRow.findIndex(cell => cell.includes('JANUARY'));
      if (foundIdx !== -1) {
        headerRowIdx = i;
        monthsDataColIndex = foundIdx;
        dataStartRowIdx = i + 2; 
        break;
      }
    }

    if (headerRowIdx === -1 && (type.includes('water') || type.includes('electricity'))) return [];

    let lastKnownFacility = '';

    lines.forEach((line, idx) => {
        if (idx < dataStartRowIdx && type !== 'fuel' && type !== 'vehicle_master') return;
        
        const cols = splitRow(line);
        if (cols.length < 2) return;

        if (type === 'vehicle_master') {
            const plate = cols[0]?.trim();
            if (plate && plate.length > 2 && idx > 0 && !plate.includes('PLATE')) {
                results.push({ plate });
            }
        } else if (type === 'water_logs') {
            let facilityName = cols[0]?.trim();
            if (!facilityName || facilityName === '') facilityName = lastKnownFacility;
            else lastKnownFacility = facilityName;
            if (!facilityName || facilityName.toUpperCase().includes('TOTAL')) return;
            const monthlyData: any = {};
            MONTHS_ORDER.forEach((m, mIdx) => {
                const energyIdx = 3 + (mIdx * 2);
                const amountIdx = 4 + (mIdx * 2);
                monthlyData[m] = { energy: parseNumber(cols[energyIdx]), amount: parseNumber(cols[amountIdx]) };
            });
            results.push({ id: `water-log-${idx}`, building: facilityName, office: cols[1]?.trim() || '-', accountNo: cols[2]?.trim() || '-', monthly: monthlyData, type: 'water', year: 2026 });
        } else if (type === 'water_matrix') {
            const officeName = cols[0]?.trim();
            if (!officeName || officeName === '' || officeName.toUpperCase() === 'GRAND TOTAL') return;
            const monthlyData: any = {};
            MONTHS_ORDER.forEach((m, mIdx) => {
                const energyIdx = 1 + (mIdx * 2);
                const amountIdx = 2 + (mIdx * 2);
                monthlyData[m] = { energy: parseNumber(cols[energyIdx]), amount: parseNumber(cols[amountIdx]) };
            });
            results.push({ id: `water-matrix-${idx}`, building: officeName, office: officeName, accountNo: '-', monthly: monthlyData, type: 'water', year: 2026 });
        } else if (type === 'electricity' || type === 'electricity_ledger') {
            let facilityNameRaw = cols[0]?.trim();
            if (!facilityNameRaw || facilityNameRaw === '') facilityNameRaw = lastKnownFacility;
            else lastKnownFacility = facilityNameRaw;
            if (!facilityNameRaw) return;
            const upperName = facilityNameRaw.toUpperCase();
            
            const headerKeywords = ['GRAND TOTAL', 'PERIOD COVERED', 'FACILITY', 'PARENT OFFICE'];
            if (headerKeywords.some(k => upperName === k)) return;
            
            let dataStartIndex = monthsDataColIndex !== -1 ? monthsDataColIndex : (type === 'electricity' ? 1 : 3);
            let parentOffice = (dataStartIndex > 1 && cols[1]) ? cols[1].trim() : ''; 
            let accountNo = (dataStartIndex > 2 && cols[2]) ? cols[2].trim() : '';
            
            const monthlyData: any = {};
            let rowHasData = false;
            MONTHS_ORDER.forEach((m, mIdx) => {
                const energyVal = parseNumber(cols[dataStartIndex + (mIdx * 2)]);
                const amountVal = parseNumber(cols[dataStartIndex + 1 + (mIdx * 2)]);
                monthlyData[m] = { energy: energyVal, amount: amountVal };
                if (energyVal !== 0 || amountVal !== 0) rowHasData = true;
            });

            if (!rowHasData && type === 'electricity_ledger') return;

            results.push({
                id: `${type}-${idx}`,
                building: facilityNameRaw,
                parentOffice: parentOffice,
                accountNo: accountNo,
                monthly: monthlyData,
                type: type,
                year: 2026 
            });
        } else if (type === 'fuel') {
            const monthRaw = (cols[4] || '').trim().toUpperCase();
            const isMatch = MONTHS_ORDER.some(m => monthRaw.includes(m));
            if (!isMatch) return;
            results.push({
                id: `fuel-${idx}`,
                month: monthRaw,
                day: parseInt(cols[5]) || 1,
                year: parseInt(cols[6]) || 2026,
                tripTicket: cols[7] || '-',
                office: cols[8] || 'UNSPECIFIED',
                plateNumber: cols[9] || '-',
                amount: parseNumber(cols[10]), 
                unitCost: parseNumber(cols[11]),
                cost: parseNumber(cols[12]), 
                orNumber: cols[13] || '-',
                odometer: parseNumber(cols[14]),
                fuelType: cols[15] || '-',
                type: 'fuel'
            });
        }
    });
    return results;
  }, []);

  const fetchData = useCallback(async (type: string, manual = false) => {
    try {
      if (manual) setIsRefreshing(true);
      const url = sheetUrls[type as keyof typeof sheetUrls] || (DEFAULT_SHEETS as any)[type];
      if (!url) { if (manual) setIsRefreshing(false); return; }
      const exportUrl = getExportUrl(url);
      if (!exportUrl) { if (manual) setIsRefreshing(false); return; }
      const result = await fetchCsvData(exportUrl);
      if (result.error) throw new Error(result.error);
      const parsed = parseRecords(result.data!, type);
      setRecords(prev => ({ ...prev, [type]: parsed }));
      setLastSyncTime(new Date().toLocaleTimeString());
      if (manual) toast({ title: 'Sync Successful', description: `Latest ${type} data loaded.` });
    } catch (err: any) { if (manual) toast({ variant: 'destructive', title: 'Sync Failed', description: err.message }); }
    finally { if (manual) setIsRefreshing(false); }
  }, [getExportUrl, parseRecords, sheetUrls, toast]);

  useEffect(() => {
    const init = async () => {
      setIsLoading(true);
      await Promise.all(['fuel', 'electricity', 'electricity_ledger', 'water_matrix', 'water_logs', 'vehicle_master'].map(t => fetchData(t)));
      setIsLoading(false);
    };
    init();
  }, [fetchData]);

  const currentTabParents = useMemo(() => {
    const names = new Set<string>();
    if (activeTab === 'electricity') {
      (records['electricity_ledger'] || []).forEach(r => {
        const val = (r.parentOffice || '').trim();
        const hasLetter = /[a-zA-Z]/.test(val);
        if (val && val.length > 1 && hasLetter) names.add(val);
      });
    } else {
      (records[activeTab === 'water' ? 'water_matrix' : activeTab] || []).forEach(r => {
        const val = (r.office || r.building || '').trim();
        if (val) names.add(val);
      });
    }
    return Array.from(names).sort();
  }, [activeTab, records]);

  const clearFilters = () => { setSelectedMonth('all'); setSelectedParent('all'); setSelectedSemester('all'); };

  const handlePrintFullReport = () => {
    window.print();
  };

  const UtilityView = ({ type }: { type: 'electricity' | 'fuel' | 'water' }) => {
    const [currentPage, setCurrentPage] = useState(1);
    const [logsPage, setLogsPage] = useState(1);
    const [ledgerPage, setLedgerPage] = useState(1);
    const [officeSummaryPage, setOfficeSummaryPage] = useState(1);
    const [matrixSearch, setMatrixSearch] = useState('');
    const [selectedFacilities, setSelectedFacilities] = useState<string[]>([]);

    const sourceKey = type === 'water' ? 'water_matrix' : type;
    const showS1 = selectedSemester === 'all' || selectedSemester === '1';
    const showS2 = selectedSemester === 'all' || selectedSemester === '2';

    const ledgerFacilities = useMemo(() => {
        const source = type === 'electricity' ? (records.electricity_ledger || []) : (records.water_logs || []);
        const names = new Set<string>();
        source.forEach(r => {
            if (r.building) names.add(r.building);
        });
        return Array.from(names).sort();
    }, [records, type]);

    const filteredData = useMemo(() => {
      const source = (records[sourceKey] || []);
      let processed = source.filter(r => {
          if (selectedParent === 'all') return true;
          const filterTerm = selectedParent.toLowerCase();
          const pOff = (r.parentOffice || '').toLowerCase();
          const bldg = (r.building || '').toLowerCase();
          const off = (r.office || '').toLowerCase();
          
          if (pOff === filterTerm) return true;
          if (bldg.includes(filterTerm) || off.includes(filterTerm)) return true;
          
          return false;
      });

      if (matrixSearch) {
          const q = matrixSearch.toLowerCase();
          processed = processed.filter(r => 
              (r.building || '').toLowerCase().includes(q) || 
              (r.office || '').toLowerCase().includes(q) ||
              (r.accountNo || '').toLowerCase().includes(q)
          );
      }
      
      if (type === 'electricity' && sourceKey === 'electricity') {
          const map = new Map<string, any>();
          processed.forEach(item => {
              const key = item.building;
              if (!map.has(key)) {
                  map.set(key, JSON.parse(JSON.stringify(item)));
              } else {
                  const existing = map.get(key);
                  MONTHS_ORDER.forEach(m => {
                      existing.monthly[m].energy += (item.monthly?.[m]?.energy || 0);
                      existing.monthly[m].amount += (item.monthly?.[m]?.amount || 0);
                  });
              }
          });
          processed = Array.from(map.values());
      }
      return processed;
    }, [records, sourceKey, selectedParent, type, matrixSearch]);

    const filteredLogsData = useMemo(() => {
        let data = (records.water_logs || []).filter(r => selectedParent === 'all' || r.office === selectedParent || r.building === selectedParent);
        if (selectedFacilities.length > 0) {
            data = data.filter(r => selectedFacilities.includes(r.building));
        }
        return data;
    }, [records, selectedParent, selectedFacilities]);

    const filteredLedgerData = useMemo(() => {
        let data = (records.electricity_ledger || []).filter(r => selectedParent === 'all' || r.parentOffice === selectedParent || r.office === selectedParent || r.building === selectedParent);
        if (selectedFacilities.length > 0) {
            data = data.filter(r => selectedFacilities.includes(r.building));
        }
        return data;
    }, [records, selectedParent, selectedFacilities]);

    const unit = type === 'electricity' ? 'kWh' : type === 'water' ? 'Cu. M.' : 'L';

    const totals = useMemo(() => {
        let cost = 0, amount = 0;
        filteredData.forEach(r => {
            const months = selectedSemester === '1' ? S1_MONTHS : (selectedSemester === '2' ? S2_MONTHS : MONTHS_ORDER);
            months.forEach(m => {
                amount += (r.monthly?.[m]?.energy || 0);
                cost += (r.monthly?.[m]?.amount || 0);
            });
        });
        return { cost, amount };
    }, [filteredData, selectedSemester]);

    const officeTotals = useMemo(() => {
        const officeMap = new Map<string, { office: string, amount: number, cost: number }>();
        filteredData.forEach(r => {
            const off = (r.office || r.building || 'UNSPECIFIED').trim();
            if (!officeMap.has(off)) {
              officeMap.set(off, { office: off, amount: 0, cost: 0 });
            }
            const entry = officeMap.get(off)!;
            const months = selectedSemester === '1' ? S1_MONTHS : (selectedSemester === '2' ? S2_MONTHS : MONTHS_ORDER);
            months.forEach(m => {
                entry.amount += (r.monthly?.[m]?.energy || 0);
                entry.cost += (r.monthly?.[m]?.amount || 0);
            });
        });
        return Array.from(officeMap.values()).sort((a, b) => b.amount - a.amount);
    }, [filteredData, selectedSemester]);

    const chartData = useMemo(() => {
      const activeMonths = selectedSemester === '1' ? S1_MONTHS : (selectedSemester === '2' ? S2_MONTHS : MONTHS_ORDER);
      const chartSource = type === 'water' ? (records.water_logs || []) : (type === 'electricity' ? (records.electricity_ledger || []) : (records.fuel || []));
      const filtered = chartSource.filter(r => selectedParent === 'all' || r.parentOffice === selectedParent || r.office === selectedParent || r.building === selectedParent);

      return activeMonths.map(m => {
        const amount = filtered.reduce((s, r) => {
          if (type === 'fuel') return s + (r.month && r.month.toUpperCase().includes(m) ? (r.amount || 0) : 0);
          return s + (r.monthly?.[m]?.energy || 0);
        }, 0);
        return { month: m.substring(0,3), amount };
      });
    }, [records, type, selectedSemester, selectedParent]);

    const totalPagesOfficeSummary = Math.ceil(officeTotals.length / 10);

    const handleExportOfficeSummary = () => {
      const headers = ["Rank", "Office", `Total ${unit}`, "Total Cost (PHP)"];
      const rows = officeTotals.map((r, i) => [i + 1, r.office, r.amount.toFixed(2), r.cost.toFixed(2)]);
      exportToCsv(rows, headers, `${type.toUpperCase()}_Office_Summary`);
    };

    const handlePrintOfficeSummary = () => {
        const doc = new jsPDF({ orientation: 'p', unit: 'pt', format: 'legal' });
        const pageWidth = doc.internal.pageSize.getWidth();
        doc.setFontSize(14);
        doc.text(`${type.toUpperCase()} OFFICE CONSUMPTION SUMMARY`, pageWidth / 2, 40, { align: 'center' });
        doc.setFontSize(10);
        doc.text(`Period: ${selectedSemester === 'all' ? 'Full Year 2026' : `Semester ${selectedSemester} 2026`}`, pageWidth / 2, 55, { align: 'center' });
        doc.text(`Generated on: ${new Date().toLocaleString()}`, pageWidth / 2, 70, { align: 'center' });

        const headers = [["RANK", "OFFICE / RESPONSIBILITY CENTER", `TOTAL ${unit.toUpperCase()}`, "TOTAL COST (PHP)"]];
        const body = officeTotals.map((r, i) => [
            i + 1,
            r.office.toUpperCase(),
            r.amount.toLocaleString(undefined, { minimumFractionDigits: 2 }),
            `P ${r.cost.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
        ]);

        (doc as any).autoTable({
            startY: 90,
            head: headers,
            body: body,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 4 },
            headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] }
        });

        doc.save(`${type}_office_summary.pdf`);
    };

    const handleExportCollectiveMatrix = () => {
      const activeMonths = selectedSemester === '1' ? S1_MONTHS : (selectedSemester === '2' ? S2_MONTHS : MONTHS_ORDER);
      const headers = ["Office / Facility", "Account No."];
      
      activeMonths.forEach(m => {
          headers.push(`${m} (${unit})`);
          headers.push(`${m} (PHP)`);
      });

      const rows = filteredData.map(row => {
          const rowData = [row.building, row.accountNo || '-'];
          activeMonths.forEach(m => {
              rowData.push(row.monthly?.[m]?.energy || 0);
              rowData.push(row.monthly?.[m]?.amount || 0);
          });
          return rowData;
      });

      exportToCsv(rows, headers, `${type.toUpperCase()}_Collective_Matrix`);
    };

    const handlePrintCollectiveMatrix = () => {
        const activeMonths = selectedSemester === '1' ? S1_MONTHS : (selectedSemester === '2' ? S2_MONTHS : MONTHS_ORDER);
        const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'legal' });
        const pageWidth = doc.internal.pageSize.getWidth();
        
        doc.setFontSize(14);
        doc.text(`${type.toUpperCase()} COLLECTIVE MATRIX`, pageWidth / 2, 40, { align: 'center' });
        doc.setFontSize(10);
        doc.text(`Period: ${selectedSemester === 'all' ? 'Full Year 2026' : `Semester ${selectedSemester} 2026`}`, pageWidth / 2, 55, { align: 'center' });
        doc.text(`Generated on: ${new Date().toLocaleString()}`, pageWidth / 2, 70, { align: 'center' });

        const headers = [["OFFICE / FACILITY", "ACCOUNT NO."]];
        activeMonths.forEach(m => {
            headers[0].push(`${m} (${unit})`);
            headers[0].push(`${m} (PHP)`);
        });

        const body = filteredData.map(row => {
            const rowData = [row.building, row.accountNo || '-'];
            activeMonths.forEach(m => {
                rowData.push((row.monthly?.[m]?.energy || 0).toLocaleString(undefined, {minimumFractionDigits: 2}));
                rowData.push((row.monthly?.[m]?.amount || 0).toLocaleString(undefined, {minimumFractionDigits: 2}));
            });
            return rowData;
        });

        (doc as any).autoTable({
            startY: 90,
            head: headers,
            body: body,
            theme: 'grid',
            styles: { fontSize: 5, cellPadding: 2 },
            headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] }
        });

        doc.save(`${type}_matrix.pdf`);
    };

    const handleExportLedger = () => {
      const activeMonths = selectedSemester === '1' ? S1_MONTHS : (selectedSemester === '2' ? S2_MONTHS : MONTHS_ORDER);
      const headers = ["Office / Facility", "Parent Office", "Account No."];
      
      activeMonths.forEach(m => {
          headers.push(`${m} (${unit})`);
          headers.push(`${m} (PHP)`);
      });

      const dataToUse = type === 'electricity' ? filteredLedgerData : filteredLogsData;
      const rows = dataToUse.map(row => {
          const rowData = [row.building, row.parentOffice || row.office || '-', row.accountNo || '-'];
          activeMonths.forEach(m => {
              rowData.push(row.monthly?.[m]?.energy || 0);
              rowData.push(row.monthly?.[m]?.amount || 0);
          });
          return rowData;
      });

      exportToCsv(rows, headers, `${type.toUpperCase()}_Transaction_Ledger`);
    };

    const handlePrintLedger = () => {
        const activeMonths = selectedSemester === '1' ? S1_MONTHS : (selectedSemester === '2' ? S2_MONTHS : MONTHS_ORDER);
        const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'legal' });
        const pageWidth = doc.internal.pageSize.getWidth();
        
        doc.setFontSize(14);
        doc.text(`${type.toUpperCase()} TRANSACTION LEDGER`, pageWidth / 2, 40, { align: 'center' });
        doc.setFontSize(10);
        doc.text(`Period: ${selectedSemester === 'all' ? 'Full Year 2026' : `Semester ${selectedSemester} 2026`}`, pageWidth / 2, 55, { align: 'center' });
        doc.text(`Generated on: ${new Date().toLocaleString()}`, pageWidth / 2, 70, { align: 'center' });

        const headers = [["OFFICE / FACILITY", "PARENT OFFICE", "ACCOUNT NO."]];
        activeMonths.forEach(m => {
            headers[0].push(`${m} (${unit})`);
            headers[0].push(`${m} (PHP)`);
        });

        const dataToUse = type === 'electricity' ? filteredLedgerData : filteredLogsData;
        const body = dataToUse.map(row => {
            const rowData = [row.building, row.parentOffice || row.office || '-', row.accountNo || '-'];
            activeMonths.forEach(m => {
                rowData.push((row.monthly?.[m]?.energy || 0).toLocaleString(undefined, {minimumFractionDigits: 2}));
                rowData.push((row.monthly?.[m]?.amount || 0).toLocaleString(undefined, {minimumFractionDigits: 2}));
            });
            return rowData;
        });

        (doc as any).autoTable({
            startY: 90,
            head: headers,
            body: body,
            theme: 'grid',
            styles: { fontSize: 5, cellPadding: 2 },
            headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] }
        });

        doc.save(`${type}_ledger.pdf`);
    };

    const MatrixTable = ({ data, showDetails = false, showParent = false }: { data: any[], showDetails?: boolean, showParent?: boolean }) => (
        <Table className="text-[10px] border-collapse" style={{ minWidth: 800 }}>
            <TableHeader>
              <TableRow className="bg-[#1e293b] border-b border-[#334155] text-gray-300">
                <TableHead className="text-gray-300 font-bold border-r border-[#334155] sticky left-0 z-40 bg-[#1e293b] min-w-[250px] text-center" rowSpan={3}>OFFICE / FACILITY</TableHead>
                {showParent && <TableHead className="text-gray-300 font-bold border-r border-[#334155] sticky left-[250px] z-40 bg-[#1e293b] min-w-[180px] text-center" rowSpan={3}>PARENT OFFICE</TableHead>}
                {showDetails && <TableHead className={cn("text-gray-300 font-bold border-r border-[#334155] z-40 bg-[#1e293b] min-w-[150px] text-center", showParent ? "sticky left-[430px]" : "sticky left-[250px]")} rowSpan={3}>ACCOUNT NO.</TableHead>}
                {showS1 && <TableHead className="text-gray-300 font-bold border-r border-[#334155] text-center" colSpan={S1_MONTHS.length * 2 + 2}>FIRST SEMESTER 2026</TableHead>}
                {showS2 && <TableHead className="text-gray-300 font-bold border-r border-[#334155] text-center" colSpan={S2_MONTHS.length * 2 + 2}>SECOND SEMESTER 2026</TableHead>}
              </TableRow>
              <TableRow className="bg-[#1e293b] border-b border-[#334155]">
                 {showS1 && S1_MONTHS.map(m => <TableHead key={m} className="text-center text-gray-300 border-r border-[#334155]" colSpan={2}>{m}</TableHead>)}
                 {showS1 && <TableHead className="text-center text-accent bg-accent/10 border-r border-[#334155]" colSpan={2}>S1 TOTAL</TableHead>}
                 {showS2 && S2_MONTHS.map(m => <TableHead key={m} className="text-center text-gray-300 border-r border-[#334155]" colSpan={2}>{m}</TableHead>)}
                 {showS2 && <TableHead className="text-center text-accent bg-accent/10 border-r border-[#334155]" colSpan={2}>S2 TOTAL</TableHead>}
              </TableRow>
              <TableRow className="bg-[#1e293b] border-b border-[#334155]">
                 {Array.from({length: (showS1 ? 7 : 0) + (showS2 ? 7 : 0)}).map((_, i) => (
                    <Fragment key={i}>
                        <TableHead className="text-[8px] text-gray-400 border-r border-[#334155] text-center px-1">{unit}</TableHead>
                        <TableHead className="text-[8px] text-gray-400 border-r border-[#334155] text-center px-1">PHP</TableHead>
                    </Fragment>
                 ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length > 0 ? data.map((row, rIdx) => {
                const s1Qty = S1_MONTHS.reduce((s, m) => s + (row.monthly?.[m]?.energy || 0), 0);
                const s1Amt = S1_MONTHS.reduce((s, m) => s + (row.monthly?.[m]?.amount || 0), 0);
                const s2Qty = S2_MONTHS.reduce((s, m) => s + (row.monthly?.[m]?.energy || 0), 0);
                const s2Amt = S2_MONTHS.reduce((s, m) => s + (row.monthly?.[m]?.amount || 0), 0);
                return (
                  <TableRow key={rIdx} className="border-b border-[#1e293b] hover:bg-[#1e293b]/50 h-10">
                      <TableCell className="font-bold text-gray-200 border-r border-[#1e293b] sticky left-0 z-30 bg-[#0f172a] whitespace-nowrap uppercase truncate max-w-[250px]">{row.building}</TableCell>
                      {showParent && <TableCell className="text-gray-300 border-r border-[#1e293b] sticky left-[250px] z-30 bg-[#0f172a] uppercase text-[9px] truncate max-w-[180px]">{row.parentOffice}</TableCell>}
                      {showDetails && <TableCell className={cn("text-gray-400 border-r border-[#1e293b] z-30 bg-[#0f172a] font-mono", showParent ? "sticky left-[430px]" : "sticky left-[250px]")}>{row.accountNo}</TableCell>}
                      {showS1 && S1_MONTHS.map(m => (
                          <Fragment key={m}>
                              <TableCell className="text-right border-r border-[#1e293b]/30 text-gray-300">{row.monthly?.[m]?.energy?.toLocaleString(undefined, {minimumFractionDigits: 2}) || '0.00'}</TableCell>
                              <TableCell className="text-right border-r border-[#1e293b] text-blue-300">₱{row.monthly?.[m]?.amount?.toLocaleString(undefined,{minimumFractionDigits:2}) || '0.00'}</TableCell>
                          </Fragment>
                      ))}
                      {showS1 && <><TableCell className="text-right border-r border-[#1e293b] bg-accent/5 text-accent font-bold">{s1Qty.toLocaleString(undefined, {minimumFractionDigits: 2})}</TableCell><TableCell className="text-right border-r border-[#1e293b] bg-accent/5 text-accent font-bold">₱{s1Amt.toLocaleString(undefined, {minimumFractionDigits: 2})}</TableCell></>}
                      {showS2 && S2_MONTHS.map(m => (
                          <Fragment key={m}>
                              <TableCell className="text-right border-r border-[#1e293b]/30 text-gray-300">{row.monthly?.[m]?.energy?.toLocaleString(undefined, {minimumFractionDigits: 2}) || '0.00'}</TableCell>
                              <TableCell className="text-right border-r border-[#1e293b] text-blue-300">₱{row.monthly?.[m]?.amount?.toLocaleString(undefined,{minimumFractionDigits:2}) || '0.00'}</TableCell>
                          </Fragment>
                      ))}
                      {showS2 && <><TableCell className="text-right border-r border-[#1e293b] bg-accent/5 text-accent font-bold">{s2Qty.toLocaleString(undefined, {minimumFractionDigits: 2})}</TableCell><TableCell className="text-right border-r border-[#1e293b] bg-accent/5 text-accent font-bold">₱{s2Amt.toLocaleString(undefined, {minimumFractionDigits: 2})}</TableCell></>}
                  </TableRow>
                )
              }) : <TableRow><TableCell colSpan={40} className="text-center py-20 opacity-40"><Loader2 className="h-8 w-8 mx-auto mb-2 animate-spin"/><p>Loading or no data found.</p></TableCell></TableRow>}
            </TableBody>
        </Table>
    );

    return (
        <div className="space-y-6 w-full max-w-full overflow-hidden pb-12 print:space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card><CardHeader className="pb-2"><CardDescription>Total Cost ({selectedSemester === 'all' ? '2026' : `S${selectedSemester}`})</CardDescription><CardTitle className="text-2xl font-bold">₱{totals.cost.toLocaleString(undefined,{minimumFractionDigits:2})}</CardTitle></CardHeader></Card>
                <Card><CardHeader className="pb-2"><CardDescription>Total {unit} ({selectedSemester === 'all' ? '2026' : `S${selectedSemester}`})</CardDescription><CardTitle className="text-2xl font-bold">{totals.amount.toLocaleString()} {unit}</CardTitle></CardHeader></Card>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-2 print:border-none print:shadow-none"><CardHeader><CardTitle className="text-lg flex items-center gap-2 font-headline"><TrendingUp className="h-5 w-5 text-primary"/> Trends</CardTitle></CardHeader><CardContent className="h-[250px]"><ResponsiveContainer width="100%" height="100%"><LineChart data={chartData}><CartesianGrid vertical={false} strokeDasharray="3 3"/><XAxis dataKey="month"/><YAxis/><Tooltip/><Line name={unit} type="monotone" dataKey="amount" stroke="hsl(var(--primary))" strokeWidth={2}/></LineChart></ResponsiveContainer></CardContent></Card>
              <TrendComparison data={chartData} unit={unit} />
            </div>

            <Card className="bg-[#0f172a] text-white border-none shadow-xl print:bg-white print:text-black print:border print:shadow-none">
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle className="text-lg flex items-center gap-2 font-headline">
                                <Calculator className="h-5 w-5 text-accent print:text-primary"/> OFFICE CONSUMPTION SUMMARY
                            </CardTitle>
                            <CardDescription className="text-gray-400 print:text-gray-600">Total volume and costs aggregated by office for the selected period.</CardDescription>
                        </div>
                        <div className="flex items-center gap-1 print:hidden">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={handlePrintOfficeSummary} title="Print Report (PDF)">
                                <Printer className="h-4 w-4"/>
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={handleExportOfficeSummary} title="Export to Excel (CSV)">
                                <Download className="h-4 w-4"/>
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0 overflow-x-auto">
                    <Table className="text-[10px]">
                        <TableHeader>
                            <TableRow className="bg-[#1e293b] border-b border-[#334155] text-gray-300 print:bg-gray-100 print:text-black">
                                <TableHead className="w-12 text-center">RANK</TableHead>
                                <TableHead>OFFICE / RESPONSIBILITY CENTER</TableHead>
                                <TableHead className="text-right">TOTAL {unit.toUpperCase()}</TableHead>
                                <TableHead className="text-right">TOTAL COST (PHP)</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {officeTotals.slice((officeSummaryPage-1)*10, officeSummaryPage*10).map((r, idx) => (
                                <TableRow key={idx} className="border-b border-[#1e293b] hover:bg-[#1e293b]/50 h-10 print:border-gray-200">
                                    <TableCell className="text-center font-bold text-gray-400">#{(officeSummaryPage-1)*10 + idx + 1}</TableCell>
                                    <TableCell className="font-bold text-gray-200 uppercase print:text-black">{r.office}</TableCell>
                                    <TableCell className="text-right font-mono text-gray-300 print:text-black">{r.amount.toLocaleString(undefined, {minimumFractionDigits: 2})} {unit}</TableCell>
                                    <TableCell className="text-right text-blue-300 font-bold print:text-blue-600">₱{r.cost.toLocaleString(undefined, {minimumFractionDigits: 2})}</TableCell>
                                </TableRow>
                            ))}
                            {officeTotals.length === 0 && <TableRow><TableCell colSpan={4} className="text-center py-10 opacity-40 italic">No aggregated records found.</TableCell></TableRow>}
                        </TableBody>
                    </Table>
                </CardContent>
                <CardFooter className="justify-end border-t border-[#1e293b] py-4 print:hidden">
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" onClick={()=>setOfficeSummaryPage(p=>Math.max(1, p-1))} disabled={officeSummaryPage===1} className="text-gray-400 hover:text-white font-medium">Prev</Button>
                        <Input 
                          type="number" 
                          min={1} 
                          max={totalPagesOfficeSummary} 
                          className="w-12 h-8 text-center bg-[#1e293b] border-[#334155] text-white text-xs font-semibold rounded-md" 
                          value={officeSummaryPage} 
                          onChange={e=>{const v=parseInt(e.target.value); if(v>=1 && v<=totalPagesOfficeSummary) setOfficeSummaryPage(v);}} 
                        />
                        <Button variant="ghost" size="sm" onClick={()=>setOfficeSummaryPage(p=>Math.min(totalPagesOfficeSummary, p+1))} disabled={officeSummaryPage >= totalPagesOfficeSummary} className="text-gray-400 hover:text-white font-medium">Next</Button>
                    </div>
                </CardFooter>
            </Card>

            <div className="space-y-8 print:break-before-page">
                <Card className="bg-[#0f172a] text-white border-none shadow-xl print:bg-white print:text-black print:border print:shadow-none">
                    <CardHeader>
                        <div className="flex justify-between items-center flex-wrap gap-4">
                            <div className="flex items-center gap-4">
                                <CardTitle className="text-lg flex items-center gap-2 font-headline">
                                  {type === 'water' ? <History className="h-5 w-5 text-blue-400"/> : <LayoutList className="h-5 w-5 text-accent print:text-primary"/>}
                                  {type === 'water' ? 'LOG HISTORY' : 'TRANSACTION LEDGER'}
                                </CardTitle>
                                <div className="w-64 print:hidden">
                                  <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                          <Button variant="outline" size="sm" className="h-8 bg-[#1e293b] border-[#334155] text-[10px] text-gray-300 w-full justify-between">
                                              {selectedFacilities.length === 0 ? "All Facilities" : `${selectedFacilities.length} Selected`}
                                              <ChevronDown className="h-3 w-3 ml-2 opacity-50" />
                                          </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent className="bg-[#1e293b] border-[#334155] text-white w-64 max-h-80 overflow-y-auto">
                                          <DropdownMenuLabel className="text-[10px] text-gray-400">Select Facilities</DropdownMenuLabel>
                                          <DropdownMenuSeparator className="bg-[#334155]" />
                                          <DropdownMenuCheckboxItem
                                              checked={selectedFacilities.length === ledgerFacilities.length && ledgerFacilities.length > 0}
                                              onCheckedChange={() => {
                                                  if (selectedFacilities.length === ledgerFacilities.length) setSelectedFacilities([]);
                                                  else setSelectedFacilities(ledgerFacilities);
                                                  setLedgerPage(1);
                                                  setLogsPage(1);
                                              }}
                                              className="text-[10px]"
                                          >
                                              Select All
                                          </DropdownMenuCheckboxItem>
                                          <DropdownMenuSeparator className="bg-[#334155]" />
                                          {ledgerFacilities.map(f => (
                                              <DropdownMenuCheckboxItem
                                                  key={f}
                                                  checked={selectedFacilities.includes(f)}
                                                  onCheckedChange={(checked) => {
                                                      if (checked) setSelectedFacilities([...selectedFacilities, f]);
                                                      else setSelectedFacilities(selectedFacilities.filter(item => item !== f));
                                                      setLedgerPage(1);
                                                      setLogsPage(1);
                                                  }}
                                                  className="text-[10px]"
                                              >
                                                  {f}
                                              </DropdownMenuCheckboxItem>
                                          ))}
                                      </DropdownMenuContent>
                                  </DropdownMenu>
                                </div>
                            </div>
                            <div className="flex items-center gap-1 print:hidden">
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={handlePrintLedger} title="Print Report (PDF)">
                                    <Printer className="h-4 w-4"/>
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={handleExportLedger} title="Export to Excel (CSV)">
                                    <Download className="h-4 w-4"/>
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0 overflow-x-auto">
                      <MatrixTable 
                        data={type === 'electricity' ? filteredLedgerData.slice((ledgerPage-1)*20, ledgerPage*20) : filteredLogsData.slice((logsPage-1)*20, logsPage*20)} 
                        showDetails 
                        showParent={type === 'electricity'}
                      />
                    </CardContent>
                    <CardFooter className="justify-end border-t border-[#1e293b] py-4 print:hidden">
                        <div className="flex items-center gap-2">
                            <Button variant="ghost" size="sm" onClick={()=> type === 'electricity' ? setLedgerPage(p=>p-1) : setLogsPage(p=>p-1)} disabled={type === 'electricity' ? ledgerPage===1 : logsPage===1} className="text-gray-400 hover:text-white font-medium">Prev</Button>
                            <Input 
                              type="number" 
                              min={1} 
                              max={Math.ceil((type === 'electricity' ? filteredLedgerData.length : filteredLogsData.length)/20)} 
                              className="w-12 h-8 text-center bg-[#1e293b] border-[#334155] text-white text-xs font-semibold rounded-md" 
                              value={type === 'electricity' ? ledgerPage : logsPage} 
                              onChange={e=> type === 'electricity' ? setLedgerPage(Number(e.target.value)||1) : setLogsPage(Number(e.target.value)||1)} 
                            />
                            <Button variant="ghost" size="sm" onClick={()=> type === 'electricity' ? setLedgerPage(p=>p+1) : setLogsPage(p=>p+1)} disabled={type === 'electricity' ? filteredLedgerData.length <= ledgerPage*20 : filteredLogsData.length <= logsPage*20} className="text-gray-400 hover:text-white font-medium">Next</Button>
                        </div>
                    </CardFooter>
                </Card>

                <Card className="bg-[#0f172a] text-white border-none shadow-xl print:bg-white print:text-black print:border print:shadow-none">
                    <CardHeader>
                        <div className="flex justify-between items-center flex-wrap gap-4">
                            <div className="flex items-center gap-4">
                                <CardTitle className="text-lg flex items-center gap-2 font-headline"><History className="h-5 w-5 text-blue-400 print:text-primary"/> COLLECTIVE MATRIX</CardTitle>
                                <div className="relative w-64 print:hidden">
                                    <SearchIcon className="absolute left-2 top-2.5 h-3 w-3 text-muted-foreground" />
                                    <Input placeholder="Filter matrix view..." className="h-8 pl-7 text-[10px] bg-[#1e293b] border-[#334155]" value={matrixSearch} onChange={e => { setMatrixSearch(e.target.value); setCurrentPage(1); }} />
                                </div>
                            </div>
                            <div className="flex items-center gap-1 print:hidden">
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={handlePrintCollectiveMatrix} title="Print Report (PDF)">
                                    <Printer className="h-4 w-4"/>
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={handleExportCollectiveMatrix} title="Export to Excel (CSV)">
                                    <Download className="h-4 w-4"/>
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0 overflow-x-auto"><MatrixTable data={filteredData.slice((currentPage-1)*20, currentPage*20)} showDetails={type==='electricity'}/></CardContent>
                    <CardFooter className="justify-end border-t border-[#1e293b] py-4 print:hidden">
                        <div className="flex items-center gap-2">
                            <Button variant="ghost" size="sm" onClick={()=>setCurrentPage(p=>p-1)} disabled={currentPage===1} className="text-gray-400 hover:text-white font-medium">Prev</Button>
                            <Input 
                              type="number" 
                              min={1} 
                              max={Math.ceil(filteredData.length/20)} 
                              className="w-12 h-8 text-center bg-[#1e293b] border-[#334155] text-white text-xs font-semibold rounded-md" 
                              value={currentPage} 
                              onChange={e=>setCurrentPage(Number(e.target.value)||1)} 
                            />
                            <Button variant="ghost" size="sm" onClick={()=>setCurrentPage(p=>p+1)} disabled={filteredData.length <= currentPage*20} className="text-gray-400 hover:text-white font-medium">Next</Button>
                        </div>
                    </CardFooter>
                </Card>
            </div>
        </div>
    );
  };

  const FuelView = () => {
    const [currentPage, setCurrentPage] = useState(1);
    const [officeSummaryPage, setOfficeSummaryPage] = useState(1);
    const [officeCompPage, setOfficeCompPage] = useState(1);
    const [rankingsPage, setRankingsPage] = useState(1);
    const [selectedVehicle, setSelectedVehicle] = useState<string | null>(null);
    const [isVehiclePopoverOpen, setIsVehiclePopoverOpen] = useState(false);
    
    const [monthA, setMonthA] = useState('JANUARY');
    const [monthB, setMonthB] = useState('FEBRUARY');

    const filteredRecords = useMemo(() => {
        let data = (records.fuel || []);
        if (selectedParent !== 'all') data = data.filter(r => r.office === selectedParent);
        if (selectedMonth !== 'all') data = data.filter(r => (r.month?.toUpperCase() || '').includes(selectedMonth.toUpperCase()));
        if (selectedSemester === '1') data = data.filter(r => S1_MONTHS.some(m => (r.month?.toUpperCase() || '').includes(m)));
        else if (selectedSemester === '2') data = data.filter(r => S2_MONTHS.some(m => (r.month?.toUpperCase() || '').includes(m)));
        return data;
    }, [records.fuel, selectedParent, selectedSemester, selectedMonth]);
    
    const availablePlates = useMemo(() => {
        const plates = new Set<string>();
        (records.fuel || []).forEach(r => { if (r.plateNumber && r.plateNumber !== '-') plates.add(r.plateNumber); });
        return Array.from(plates).sort();
    }, [records.fuel]);

    const vehicleRankings = useMemo(() => {
        const map = new Map<string, { plate: string, office: string, liters: number, cost: number }>();
        filteredRecords.forEach(r => {
            const plate = r.plateNumber || '-';
            if (!map.has(plate)) map.set(plate, { plate, office: r.office, liters: 0, cost: 0 });
            const entry = map.get(plate)!;
            entry.liters += (r.amount || 0);
            entry.cost += (r.cost || 0);
        });
        return Array.from(map.values()).sort((a, b) => b.liters - a.liters);
    }, [filteredRecords]);

    const officeTotals = useMemo(() => {
        const map = new Map<string, { office: string, liters: number, cost: number }>();
        filteredRecords.forEach(r => {
            const off = r.office || 'UNSPECIFIED';
            if (!map.has(off)) map.set(off, { office: off, liters: 0, cost: 0 });
            const entry = map.get(off)!;
            entry.liters += (r.amount || 0);
            entry.cost += (r.cost || 0);
        });
        return Array.from(map.values()).sort((a, b) => b.liters - a.liters);
    }, [filteredRecords]);

    const officeComparisonRankings = useMemo(() => {
        const fuelSource = (records.fuel || []);
        const offices = Array.from(new Set(fuelSource.map(r => r.office))).sort();
        const results = offices.map(off => {
            const officeRecs = fuelSource.filter(r => r.office === off);
            const qtyA = officeRecs.reduce((s, r) => r.month?.toUpperCase().includes(monthA) ? s + (r.amount || 0) : s, 0);
            const qtyB = officeRecs.reduce((s, r) => r.month?.toUpperCase().includes(monthB) ? s + (r.amount || 0) : s, 0);
            const change = qtyA === 0 ? (qtyB > 0 ? 100 : 0) : ((qtyB - qtyA) / qtyA) * 100;
            return { office: off, qtyA, qtyB, change };
        });
        return results.sort((a, b) => b.change - a.change);
    }, [records.fuel, monthA, monthB]);

    const monthlyConsumptionSummary = useMemo(() => {
        const summary: Record<string, { gasLiters: number, gasKm: number, dieselLiters: number, dieselKm: number }> = {};
        
        MONTHS_ORDER.forEach(m => {
            summary[m] = { gasLiters: 0, gasKm: 0, dieselLiters: 0, dieselKm: 0 };
        });

        let fuelSource = records.fuel || [];
        if (selectedParent !== 'all') {
            fuelSource = fuelSource.filter(r => r.office === selectedParent);
        }
        
        const plates = Array.from(new Set(fuelSource.map(r => r.plateNumber))).filter(p => p && p !== '-');

        fuelSource.forEach(r => {
            const mMatch = MONTHS_ORDER.find(m => (r.month || '').toUpperCase().includes(m));
            if (!mMatch) return;

            const isDiesel = (r.fuelType || '').toUpperCase().includes('DIESEL');
            if (isDiesel) {
                summary[mMatch].dieselLiters += (r.amount || 0);
            } else {
                summary[mMatch].gasLiters += (r.amount || 0);
            }
        });

        plates.forEach(plate => {
            const vehicleRecs = fuelSource.filter(r => r.plateNumber === plate);
            const isDiesel = (vehicleRecs[0]?.fuelType || '').toUpperCase().includes('DIESEL');
            
            MONTHS_ORDER.forEach(m => {
                const monthRecs = vehicleRecs.filter(r => (r.month || '').toUpperCase().includes(m)).sort((a, b) => (a.day || 0) - (b.day || 0));
                if (monthRecs.length >= 2) {
                    const dist = (monthRecs[monthRecs.length - 1].odometer || 0) - (monthRecs[0].odometer || 0);
                    if (isDiesel) summary[m].dieselKm += dist;
                    else summary[m].gasKm += dist;
                }
            });
        });

        return summary;
    }, [records.fuel, selectedParent]);

    const chartData = useMemo(() => {
        const activeMonths = selectedSemester === '1' ? S1_MONTHS : (selectedSemester === '2' ? S2_MONTHS : MONTHS_ORDER);
        return activeMonths.map(m => ({
            month: m.substring(0,3), 
            amount: filteredRecords.reduce((s, r) => r.month?.toUpperCase().includes(m) ? s + (r.amount || 0) : s, 0) 
        }));
    }, [filteredRecords, selectedSemester]);
    
    const vehicleChartData = useMemo(() => {
        if (!selectedVehicle) return [];
        const activeMonths = selectedSemester === '1' ? S1_MONTHS : (selectedSemester === '2' ? S2_MONTHS : MONTHS_ORDER);
        const vehicleRecords = (records.fuel || []).filter(r => r.plateNumber === selectedVehicle);
        return activeMonths.map(m => ({ 
            month: m.substring(0,3), 
            amount: vehicleRecords.reduce((s, r) => r.month?.toUpperCase().includes(m) ? s + (r.amount || 0) : s, 0) 
        }));
    }, [records.fuel, selectedVehicle, selectedSemester]);

    const totalPagesLogs = Math.ceil(filteredRecords.length / 10);
    const totalPagesRankings = Math.ceil(vehicleRankings.length / 10);
    const totalPagesOfficeComp = Math.ceil(officeComparisonRankings.length / 10);
    const totalPagesOfficeSummary = Math.ceil(officeTotals.length / 10);

    const handleExportOfficeSummary = () => {
      const headers = ["Rank", "Office", "Total Liters", "Total Cost"];
      const rows = officeTotals.map((r, i) => [i + 1, r.office, r.liters, r.cost]);
      exportToCsv(rows, headers, "Fuel_Office_Summary");
    };

    const handlePrintOfficeSummary = () => {
        const doc = new jsPDF({ orientation: 'p', unit: 'pt', format: 'legal' });
        const pageWidth = doc.internal.pageSize.getWidth();
        doc.setFontSize(14);
        doc.text(`FUEL OFFICE CONSUMPTION SUMMARY`, pageWidth / 2, 40, { align: 'center' });
        doc.setFontSize(10);
        doc.text(`Period: ${selectedSemester === 'all' ? 'Full Year 2026' : `Semester ${selectedSemester} 2026`}`, pageWidth / 2, 55, { align: 'center' });

        const headers = [["RANK", "OFFICE / RESPONSIBILITY CENTER", "TOTAL LITERS", "TOTAL COST (PHP)"]];
        const body = officeTotals.map((r, i) => [i + 1, r.office.toUpperCase(), r.liters.toLocaleString(), `P ${r.cost.toLocaleString()}`]);

        (doc as any).autoTable({
            startY: 80,
            head: headers,
            body: body,
            theme: 'grid',
            styles: { fontSize: 8 },
            headStyles: { fillColor: [30, 41, 59] }
        });
        doc.save("fuel_office_summary.pdf");
    };

    const handleExportComparison = () => {
      const headers = ["Office", `${monthA} (L)`, `${monthB} (L)`, "Change (%)"];
      const rows = officeComparisonRankings.map(r => [r.office, r.qtyA, r.qtyB, r.change.toFixed(2)]);
      exportToCsv(rows, headers, "Fuel_Office_Comparison");
    };

    const handleExportVehicleRankings = () => {
      const headers = ["Rank", "Plate", "Office", "Total Liters", "Total Cost"];
      const rows = vehicleRankings.map((r, i) => [i + 1, r.plate, r.office, r.liters, r.cost]);
      exportToCsv(rows, headers, "Fuel_Vehicle_Rankings");
    };

    const handleExportMonthlySummary = () => {
        const headers = ["Month", "Gasoline Liters", "Gasoline KM", "Gasoline KM/L", "Diesel Liters", "Diesel KM", "Diesel KM/L"];
        const rows = MONTHS_ORDER.map(m => {
            const data = monthlyConsumptionSummary[m];
            const gasKmL = data.gasLiters > 0 ? (data.gasKm / data.gasLiters).toFixed(2) : '0.00';
            const dieselKmL = data.dieselLiters > 0 ? (data.dieselKm / data.dieselLiters).toFixed(2) : '0.00';
            return [m, data.gasLiters.toFixed(2), data.gasKm.toFixed(2), gasKmL, data.dieselLiters.toFixed(2), data.dieselKm.toFixed(2), dieselKmL];
        });
        exportToCsv(rows, headers, "Fuel_Monthly_Summary");
    };

    const handleExportFuelLogs = () => {
      const headers = ["Month", "Day", "Office", "Plate", "Liters", "Cost"];
      const rows = filteredRecords.map(r => [r.month, r.day, r.office, r.plateNumber, r.amount, r.cost]);
      exportToCsv(rows, headers, "Fuel_Detailed_Logs");
    };

    const handlePrintFuelLogs = () => {
        const doc = new jsPDF({ orientation: 'p', unit: 'pt', format: 'legal' });
        const pageWidth = doc.internal.pageSize.getWidth();
        doc.setFontSize(14);
        doc.text(`FUEL TRANSACTION LOGS`, pageWidth / 2, 40, { align: 'center' });
        
        const headers = [["MONTH", "DAY", "OFFICE", "PLATE", "LITERS", "COST"]];
        const body = filteredRecords.map(r => [r.month, r.day, r.office, r.plateNumber, r.amount, r.cost]);

        (doc as any).autoTable({
            startY: 70,
            head: headers,
            body: body,
            theme: 'striped',
            styles: { fontSize: 7 }
        });
        doc.save("fuel_logs.pdf");
    };

    return (
        <div className="space-y-6 w-full max-w-full overflow-hidden pb-12 print:space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card><CardHeader className="pb-2"><CardDescription>Total Fuel Cost</CardDescription><CardTitle className="text-2xl font-bold">₱{filteredRecords.reduce((s,r)=>s+(r.cost||0),0).toLocaleString(undefined,{minimumFractionDigits:2})}</CardTitle></CardHeader></Card>
                <Card><CardHeader className="pb-2"><CardDescription>Total Liters</CardDescription><CardTitle className="text-2xl font-bold">{filteredRecords.reduce((s,r)=>s+(r.amount||0),0).toLocaleString()} L</CardTitle></CardHeader></Card>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-2 print:border-none print:shadow-none"><CardHeader><CardTitle className="text-lg flex items-center gap-2 font-headline"><TrendingUp className="h-5 w-5 text-primary"/> Overall Fuel Trends</CardTitle></CardHeader><CardContent className="h-[250px]"><ResponsiveContainer width="100%" height="100%"><LineChart data={chartData}><CartesianGrid vertical={false} strokeDasharray="3 3"/><XAxis dataKey="month"/><YAxis/><Tooltip/><Line name="Liters" type="monotone" dataKey="amount" stroke="hsl(var(--primary))" strokeWidth={2}/></LineChart></ResponsiveContainer></CardContent></Card>
              <TrendComparison data={chartData} unit="L" />
            </div>

            <Card className="bg-[#0f172a] text-white border-none shadow-xl">
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle className="text-lg flex items-center gap-2 font-headline">
                                <FileSpreadsheet className="h-5 w-5 text-accent"/> Monthly Consumption, 2026
                            </CardTitle>
                            <CardDescription className="text-gray-400">Total liters and distance travelled {selectedParent !== 'all' ? `for ${selectedParent}` : 'summarized by month'}.</CardDescription>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary print:hidden" onClick={handleExportMonthlySummary} title="Export to Excel (CSV)">
                            <Download className="h-4 w-4"/>
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="p-0 overflow-x-auto">
                    <Table className="text-[10px] border-collapse">
                        <TableHeader>
                            <TableRow className="bg-[#1e293b] border-b border-[#334155] text-gray-300">
                                <TableHead className="text-center font-bold border-r border-[#334155]" rowSpan={2}>MONTH</TableHead>
                                <TableHead className="text-center font-bold border-r border-[#334155]" colSpan={3}>GASOLINE</TableHead>
                                <TableHead className="text-center font-bold" colSpan={3}>DIESEL</TableHead>
                            </TableRow>
                            <TableRow className="bg-[#1e293b] border-b border-[#334155] text-gray-400">
                                <TableHead className="text-center border-r border-[#334155] px-1">Gasoline, liters</TableHead>
                                <TableHead className="text-center border-r border-[#334155] px-1">Total km Travelled</TableHead>
                                <TableHead className="text-center border-r border-[#334155] px-1">km/liter</TableHead>
                                <TableHead className="text-center border-r border-[#334155] px-1">Diesel, liters</TableHead>
                                <TableHead className="text-center border-r border-[#334155] px-1">Total km Travelled</TableHead>
                                <TableHead className="text-center px-1">km/liter</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {MONTHS_ORDER.map(m => {
                                const data = monthlyConsumptionSummary[m];
                                const gasKmL = data.gasLiters > 0 ? (data.gasKm / data.gasLiters).toFixed(2) : '0.00';
                                const dieselKmL = data.dieselLiters > 0 ? (data.dieselKm / data.dieselLiters).toFixed(2) : '0.00';
                                return (
                                    <TableRow key={m} className="border-b border-[#1e293b] hover:bg-[#1e293b]/50 h-10">
                                        <TableCell className="font-bold text-gray-300 border-r border-[#1e293b]">{m}</TableCell>
                                        <TableCell className="text-center border-r border-[#1e293b]">{data.gasLiters.toLocaleString(undefined, {minimumFractionDigits: 2})}</TableCell>
                                        <TableCell className="text-center border-r border-[#1e293b]">{data.gasKm.toLocaleString(undefined, {minimumFractionDigits: 2})}</TableCell>
                                        <TableCell className="text-center border-r border-[#1e293b] font-mono text-accent">{gasKmL}</TableCell>
                                        <TableCell className="text-center border-r border-[#1e293b]">{data.dieselLiters.toLocaleString(undefined, {minimumFractionDigits: 2})}</TableCell>
                                        <TableCell className="text-center border-r border-[#1e293b]">{data.dieselKm.toLocaleString(undefined, {minimumFractionDigits: 2})}</TableCell>
                                        <TableCell className="text-center font-mono text-accent">{dieselKmL}</TableCell>
                                    </TableRow>
                                );
                            })}
                            <TableRow className="bg-[#1e293b]/80 h-12 font-bold text-gray-200">
                                <TableCell className="border-r border-[#1e293b] uppercase">Total</TableCell>
                                <TableCell className="text-center border-r border-[#1e293b]">{Object.values(monthlyConsumptionSummary).reduce((s,d)=>s+d.gasLiters,0).toLocaleString(undefined,{minimumFractionDigits:2})}</TableCell>
                                <TableCell className="text-center border-r border-[#1e293b]">{Object.values(monthlyConsumptionSummary).reduce((s,d)=>s+d.gasKm,0).toLocaleString(undefined,{minimumFractionDigits:2})}</TableCell>
                                <TableCell className="text-center border-r border-[#1e293b] text-accent">
                                    {(Object.values(monthlyConsumptionSummary).reduce((s,d)=>s+d.gasKm,0) / (Object.values(monthlyConsumptionSummary).reduce((s,d)=>s+d.gasLiters,0) || 1)).toFixed(2)}
                                </TableCell>
                                <TableCell className="text-center border-r border-[#1e293b]">{Object.values(monthlyConsumptionSummary).reduce((s,d)=>s+d.dieselLiters,0).toLocaleString(undefined,{minimumFractionDigits:2})}</TableCell>
                                <TableCell className="text-center border-r border-[#1e293b]">{Object.values(monthlyConsumptionSummary).reduce((s,d)=>s+d.dieselKm,0).toLocaleString(undefined,{minimumFractionDigits:2})}</TableCell>
                                <TableCell className="text-center text-accent">
                                    {(Object.values(monthlyConsumptionSummary).reduce((s,d)=>s+d.dieselKm,0) / (Object.values(monthlyConsumptionSummary).reduce((s,d)=>s+d.dieselLiters,0) || 1)).toFixed(2)}
                                </TableCell>
                            </TableRow>
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <Card className="bg-[#0f172a] text-white border-none shadow-xl print:bg-white print:text-black print:border print:shadow-none">
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle className="text-lg flex items-center gap-2 font-headline">
                                <Calculator className="h-5 w-5 text-accent print:text-primary"/> OFFICE CONSUMPTION SUMMARY
                            </CardTitle>
                            <CardDescription className="text-gray-400 print:text-gray-600">Total liters and costs aggregated by office for the selected period.</CardDescription>
                        </div>
                        <div className="flex items-center gap-1 print:hidden">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={handlePrintOfficeSummary} title="Print Report (PDF)">
                                <Printer className="h-4 w-4"/>
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={handleExportOfficeSummary} title="Export to Excel (CSV)">
                                <Download className="h-4 w-4"/>
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0 overflow-x-auto">
                    <Table className="text-[10px]">
                        <TableHeader>
                            <TableRow className="bg-[#1e293b] border-b border-[#334155] text-gray-300 print:bg-gray-100 print:text-black">
                                <TableHead className="w-12 text-center">RANK</TableHead>
                                <TableHead>OFFICE / RESPONSIBILITY CENTER</TableHead>
                                <TableHead className="text-right">TOTAL LITERS</TableHead>
                                <TableHead className="text-right">TOTAL COST (PHP)</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {officeTotals.slice((officeSummaryPage-1)*10, officeSummaryPage*10).map((r, idx) => (
                                <TableRow key={idx} className="border-b border-[#1e293b] hover:bg-[#1e293b]/50 h-10 print:border-gray-200">
                                    <TableCell className="text-center font-bold text-gray-400">#{(officeSummaryPage-1)*10 + idx + 1}</TableCell>
                                    <TableCell className="font-bold text-gray-200 uppercase print:text-black">{r.office}</TableCell>
                                    <TableCell className="text-right font-mono text-gray-300 print:text-black">{r.liters.toLocaleString(undefined, {minimumFractionDigits: 2})} L</TableCell>
                                    <TableCell className="text-right text-blue-300 font-bold print:text-blue-600">₱{r.cost.toLocaleString(undefined, {minimumFractionDigits: 2})}</TableCell>
                                </TableRow>
                            ))}
                            {officeTotals.length === 0 && <TableRow><TableCell colSpan={4} className="text-center py-10 opacity-40 italic">No aggregated records found.</TableCell></TableRow>}
                        </TableBody>
                    </Table>
                </CardContent>
                <CardFooter className="justify-end border-t border-[#1e293b] py-4 print:hidden">
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" onClick={()=>setOfficeSummaryPage(p=>Math.max(1, p-1))} disabled={officeSummaryPage===1} className="text-gray-400 hover:text-white font-medium">Prev</Button>
                        <Input 
                          type="number" 
                          min={1} 
                          max={totalPagesOfficeSummary} 
                          className="w-12 h-8 text-center bg-[#1e293b] border-[#334155] text-white text-xs font-semibold rounded-md" 
                          value={officeSummaryPage} 
                          onChange={e=>{const v=parseInt(e.target.value); if(v>=1 && v<=totalPagesOfficeSummary) setOfficeSummaryPage(v);}} 
                        />
                        <Button variant="ghost" size="sm" onClick={()=>setOfficeSummaryPage(p=>Math.min(totalPagesOfficeSummary, p+1))} disabled={officeSummaryPage >= totalPagesOfficeSummary} className="text-gray-400 hover:text-white font-medium">Next</Button>
                    </div>
                </CardFooter>
            </Card>

            <Card className="bg-[#1e293b]/10 border-dashed border-[#334155] print:border-none print:shadow-none print:break-before-page">
                <CardHeader>
                    <div className="flex justify-between items-center flex-wrap gap-4">
                        <CardTitle className="text-lg font-headline flex items-center gap-2"><Car className="h-5 w-5 text-accent print:text-primary"/> Vehicle Performance</CardTitle>
                        <Popover open={isVehiclePopoverOpen} onOpenChange={setIsVehiclePopoverOpen}>
                            <PopoverTrigger asChild>
                                <Button variant="outline" role="combobox" className="w-[250px] justify-between h-9 text-xs print:hidden">
                                    {selectedVehicle ? selectedVehicle : "Search Vehicle..."}
                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[250px] p-0">
                                <Command>
                                    <CommandInput placeholder="Search plate..." />
                                    <CommandList>
                                        <CommandEmpty>No vehicle found.</CommandEmpty>
                                        <CommandGroup>
                                            {availablePlates.map((plate) => (
                                                <CommandItem key={plate} value={plate} onSelect={(v) => { setSelectedVehicle(v); setIsVehiclePopoverOpen(false); }}>
                                                    <Check className={cn("mr-2 h-4 w-4", selectedVehicle === plate ? "opacity-100" : "opacity-0")} />
                                                    {plate}
                                                </CommandItem>
                                            ))}
                                        </CommandGroup>
                                    </CommandList>
                                </Command>
                            </PopoverContent>
                        </Popover>
                    </div>
                </CardHeader>
                <CardContent>
                    {!selectedVehicle ? (
                        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground opacity-50 print:hidden"><SearchIcon className="h-10 w-10 mb-2"/><p>Search for a plate number to view performance data.</p></div>
                    ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-500">
                             <Card className="lg:col-span-2 bg-[#0f172a] border-[#334155] print:bg-white print:text-black print:border-none"><CardHeader><CardTitle className="text-sm font-medium">Consumption Trend: {selectedVehicle}</CardTitle></CardHeader><CardContent className="h-[250px]"><ResponsiveContainer width="100%" height="100%"><LineChart data={vehicleChartData}><CartesianGrid vertical={false} strokeDasharray="3 3"/><XAxis dataKey="month"/><YAxis/><Tooltip/><Line name="Liters" type="monotone" dataKey="amount" stroke="hsl(var(--accent))" strokeWidth={2}/></LineChart></ResponsiveContainer></CardContent></Card>
                             <TrendComparison data={vehicleChartData} unit="L" />
                        </div>
                    )}
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 print:break-before-page">
                <Card className="bg-[#0f172a] text-white border-none shadow-xl print:bg-white print:text-black print:border print:shadow-none">
                    <CardHeader>
                        <div className="flex justify-between items-center flex-wrap gap-4">
                            <div>
                                <CardTitle className="text-lg flex items-center gap-2 font-headline"><Percent className="h-5 w-5 text-accent print:text-primary"/> OFFICE COMPARISON RANKING</CardTitle>
                                <CardDescription className="text-gray-400 print:text-gray-600">Offices ranked by percentage change between selected months.</CardDescription>
                            </div>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary print:hidden" onClick={handleExportComparison} title="Export to Excel (CSV)">
                                <Download className="h-4 w-4"/>
                            </Button>
                        </div>
                        <div className="grid grid-cols-2 gap-2 mt-4 print:hidden">
                            <div className="space-y-1">
                                <Label className="text-[10px] text-gray-500 uppercase font-bold">Month A</Label>
                                <Select value={monthA} onValueChange={setMonthA}>
                                    <SelectTrigger className="h-8 bg-[#1e293b] border-[#334155] text-xs"><SelectValue /></SelectTrigger>
                                    <SelectContent>{MONTHS_ORDER.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1">
                                <Label className="text-[10px] text-gray-500 uppercase font-bold">Month B</Label>
                                <Select value={monthB} onValueChange={setMonthB}>
                                    <SelectTrigger className="h-8 bg-[#1e293b] border-[#334155] text-xs"><SelectValue /></SelectTrigger>
                                    <SelectContent>{MONTHS_ORDER.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                                </Select>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0 overflow-x-auto">
                        <Table className="text-[10px]">
                            <TableHeader>
                                <TableRow className="bg-[#1e293b] border-b border-[#334155] text-gray-300 print:bg-gray-100 print:text-black">
                                    <TableHead>OFFICE</TableHead>
                                    <TableHead className="text-right">{monthA.substring(0,3)} (L)</TableHead>
                                    <TableHead className="text-right">{monthB.substring(0,3)} (L)</TableHead>
                                    <TableHead className="text-right">% CHANGE</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {officeComparisonRankings.slice((officeCompPage-1)*10, officeCompPage*10).map((r) => (
                                    <TableRow key={r.office} className="border-b border-[#1e293b] hover:bg-[#1e293b]/50 h-10 print:border-gray-200">
                                        <TableCell className="font-bold text-gray-300 print:text-black">{r.office}</TableCell>
                                        <TableCell className="text-right text-gray-400 print:text-black">{r.qtyA.toLocaleString()}</TableCell>
                                        <TableCell className="text-right text-gray-200 print:text-black">{r.qtyB.toLocaleString()}</TableCell>
                                        <TableCell className={cn("text-right font-bold", r.change > 0 ? "text-red-500" : r.change < 0 ? "text-green-500" : "text-gray-400")}>
                                            {r.change > 0 ? '+' : ''}{r.change.toFixed(1)}%
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                    <CardFooter className="justify-end border-t border-[#1e293b] py-4 print:hidden">
                        <div className="flex items-center gap-2">
                            <Button variant="ghost" size="sm" onClick={()=>setOfficeCompPage(p=>Math.max(1,p-1))} disabled={officeCompPage===1} className="text-gray-400 hover:text-white font-medium">Prev</Button>
                            <Input 
                              type="number" 
                              min={1} 
                              max={totalPagesOfficeComp} 
                              className="w-12 h-8 text-center bg-[#1e293b] border-[#334155] text-white text-xs font-semibold rounded-md" 
                              value={officeCompPage} 
                              onChange={e=>{const v=parseInt(e.target.value); if(v>=1 && v<=totalPagesOfficeComp) setOfficeCompPage(v);}} 
                        />
                        <Button variant="ghost" size="sm" onClick={()=>setOfficeCompPage(p=>Math.min(totalPagesOfficeComp,p+1))} disabled={officeCompPage >= totalPagesOfficeComp} className="text-gray-400 hover:text-white font-medium">Next</Button>
                    </div>
                </CardFooter>
            </Card>

            <Card className="bg-[#0f172a] text-white border-none shadow-xl print:bg-white print:text-black print:border print:shadow-none">
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle className="text-lg flex items-center gap-2 font-headline"><Trophy className="h-5 w-5 text-yellow-400 print:text-primary"/> COLLECTIVE VEHICLE RANKINGS</CardTitle>
                            <CardDescription className="text-gray-400 print:text-gray-600">Unique plate numbers listed by highest liters consumed.</CardDescription>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary print:hidden" onClick={handleExportVehicleRankings} title="Export to Excel (CSV)">
                            <Download className="h-4 w-4"/>
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="p-0 overflow-x-auto">
                    <Table className="text-[10px]">
                        <TableHeader>
                            <TableRow className="bg-[#1e293b] border-b border-[#334155] text-gray-300 print:bg-gray-100 print:text-black">
                                <TableHead className="w-12">RANK</TableHead>
                                <TableHead>PLATE NO.</TableHead>
                                <TableHead>PRIMARY OFFICE</TableHead>
                                <TableHead className="text-right">TOTAL LITERS</TableHead>
                                <TableHead className="text-right">TOTAL COST</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {vehicleRankings.slice((rankingsPage-1)*10, rankingsPage*10).map((r, idx) => (
                                <TableRow key={r.plate} className="border-b border-[#1e293b] hover:bg-[#1e293b]/50 h-10 print:border-gray-200">
                                    <TableCell className="font-bold text-gray-400">#{(rankingsPage-1)*10 + idx + 1}</TableCell>
                                    <TableCell className="font-bold text-accent print:text-primary">{r.plate}</TableCell>
                                    <TableCell className="text-gray-300 print:text-black">{r.office}</TableCell>
                                    <TableCell className="text-right font-mono print:text-black">{r.liters.toLocaleString(undefined, {minimumFractionDigits:2})} L</TableCell>
                                    <TableCell className="text-right text-blue-300 print:text-black">₱{r.cost.toLocaleString(undefined, {minimumFractionDigits: 2})}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
                <CardFooter className="justify-end border-t border-[#1e293b] py-4 print:hidden">
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" onClick={()=>setRankingsPage(p=>Math.max(1,p-1))} disabled={rankingsPage===1} className="text-gray-400 hover:text-white font-medium">Prev</Button>
                        <Input 
                          type="number" 
                          min={1} 
                          max={totalPagesRankings} 
                          className="w-12 h-8 text-center bg-[#1e293b] border-[#334155] text-white text-xs font-semibold rounded-md" 
                          value={rankingsPage} 
                          onChange={e=>{const v=parseInt(e.target.value); if(v>=1 && v<=totalPagesRankings) setRankingsPage(v);}} 
                        />
                        <Button variant="ghost" size="sm" onClick={()=>setRankingsPage(p=>Math.min(totalPagesRankings,p+1))} disabled={rankingsPage >= totalPagesRankings} className="text-gray-400 hover:text-white font-medium">Next</Button>
                    </div>
                </CardFooter>
            </Card>
        </div>

        <Card className="bg-[#0f172a] text-white border-none shadow-xl print:bg-white print:text-black print:border print:shadow-none print:break-before-page">
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle className="text-lg font-headline">FUEL LOGS</CardTitle>
                        <div className="flex items-center gap-1 print:hidden">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={handlePrintFuelLogs} title="Print Report (PDF)">
                                <Printer className="h-4 w-4"/>
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={handleExportFuelLogs} title="Export to Excel (CSV)">
                                <Download className="h-4 w-4"/>
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0 overflow-x-auto"><Table className="text-[10px]"><TableHeader><TableRow className="bg-[#1e293b] border-b border-[#334155] text-gray-300 print:bg-gray-100 print:text-black"><TableHead>MONTH</TableHead><TableHead>DAY</TableHead><TableHead>OFFICE</TableHead><TableHead>PLATE</TableHead><TableHead className="text-right">LITERS</TableHead><TableHead className="text-right">COST</TableHead></TableRow></TableHeader><TableBody>{filteredRecords.slice((currentPage-1)*10, currentPage*10).map((r,idx)=>(<TableRow key={idx} className="border-b border-[#1e293b] h-10 print:border-gray-200"><TableCell className="font-bold print:text-black">{r.month}</TableCell><TableCell className="print:text-black">{r.day}</TableCell><TableCell className="print:text-black">{r.office}</TableCell><TableCell className="font-mono print:text-black">{r.plateNumber}</TableCell><TableCell className="text-right print:text-black">{r.amount}</TableCell><TableCell className="text-right text-blue-300 print:text-black">₱{r.cost}</TableCell></TableRow>))}</TableBody></Table></CardContent>
                <CardFooter className="justify-end border-t border-[#1e293b] py-4 print:hidden">
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" onClick={()=>setCurrentPage(p=>Math.max(1, p-1))} disabled={currentPage===1} className="text-gray-400 hover:text-white font-medium">Prev</Button>
                        <Input 
                          type="number" 
                          min={1} 
                          max={totalPagesLogs} 
                          className="w-12 h-8 text-center bg-[#1e293b] border-[#334155] text-white text-xs font-semibold rounded-md" 
                          value={currentPage} 
                          onChange={e=>{const v=parseInt(e.target.value); if(v>=1 && v<=totalPagesLogs) setCurrentPage(v);}} 
                        />
                        <Button variant="ghost" size="sm" onClick={()=>setCurrentPage(p=>Math.min(totalPagesLogs, p+1))} disabled={currentPage >= totalPagesLogs} className="text-gray-400 hover:text-white font-medium">Next</Button>
                    </div>
                </CardFooter>
            </Card>
        </div>
    );
  };

  return (
    <main className="flex flex-1 flex-col gap-6 p-4 md:p-8 max-w-full overflow-hidden print:p-0 print:m-0">
      <div className="flex justify-between items-center flex-wrap gap-4 print:mb-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold font-headline flex items-center gap-2">
            <LineChartIcon className="text-primary h-8 w-8" /> Consumption Report
          </h1>
          {lastSyncTime && <p className="text-[10px] text-muted-foreground flex items-center gap-1 print:hidden"><CheckCircle2 className="h-3 w-3 text-accent"/> Last synced at {lastSyncTime}</p>}
          <p className="hidden print:block text-sm text-muted-foreground">Generated on {new Date().toLocaleString()}</p>
        </div>
        <div className="flex gap-2 print:hidden">
          <Button variant="outline" size="sm" onClick={handlePrintFullReport} className="gap-2"><Printer className="h-4 w-4" /> Print View</Button>
          <Button variant="outline" size="sm" onClick={() => setIsHelpOpen(true)} className="gap-2"><HelpCircle className="h-4 w-4" /> Link Guide</Button>
          <Button variant="outline" size="sm" onClick={() => setIsSettingsOpen(true)} className="gap-2"><Settings2 className="h-4 w-4" /> Settings</Button>
          <Button size="sm" onClick={() => fetchData(activeTab === 'water' ? 'water_matrix' : activeTab, true)} disabled={isRefreshing} className="gap-2"><RefreshCw className={cn("h-4 w-4", isRefreshing && "animate-spin")} /> Sync Tab</Button>
        </div>
      </div>
      
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4"><Loader2 className="h-10 w-10 animate-spin text-primary" /><p className="text-muted-foreground">Syncing data from Google Sheets...</p></div>
      ) : (
        <Tabs defaultValue="fuel" value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6 print:hidden">
            <TabsList className="grid grid-cols-3 w-full lg:w-[360px]">
                <TabsTrigger value="fuel">Fuel</TabsTrigger>
                <TabsTrigger value="electricity">Electric</TabsTrigger>
                <TabsTrigger value="water">Water</TabsTrigger>
            </TabsList>
            <div className="flex flex-wrap w-full lg:w-auto gap-2">
                <Select value={selectedSemester} onValueChange={setSelectedSemester}>
                    <SelectTrigger className="w-full lg:w-[150px] h-9 gap-2"><CalendarDays className="h-4 w-4 text-muted-foreground" /><SelectValue placeholder="Semester" /></SelectTrigger>
                    <SelectContent><SelectItem value="all">Full Year (2026)</SelectItem><SelectItem value="1">1st Semester</SelectItem><SelectItem value="2">2nd Semester</SelectItem></SelectContent>
                </Select>
                <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                    <SelectTrigger className="w-full lg:w-[130px] h-9"><SelectValue placeholder="Month" /></SelectTrigger>
                    <SelectContent><SelectItem value="all">All Months</SelectItem>{MONTHS_ORDER.map(m=>(<SelectItem key={m} value={m}>{m}</SelectItem>))}</SelectContent>
                </Select>
                <Select value={selectedParent} onValueChange={setSelectedParent}>
                    <SelectTrigger className="w-full lg:w-[220px] h-9"><SelectValue placeholder="Office" /></SelectTrigger>
                    <SelectContent><SelectItem value="all">All Offices</SelectItem>{currentTabParents.map(o=>(<SelectItem key={o} value={o}>{o}</SelectItem>))}</SelectContent>
                </Select>
                <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-primary" onClick={clearFilters} title="Clear Filters"><FilterX className="h-4 w-4"/></Button>
            </div>
          </div>
          <TabsContent value="fuel" className="m-0"><FuelView /></TabsContent>
          <TabsContent value="electricity" className="m-0"><UtilityView type="electricity" /></TabsContent>
          <TabsContent value="water" className="m-0"><UtilityView type="water" /></TabsContent>
        </Tabs>
      )}
      
      <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Source Settings</DialogTitle>
            <DialogDescription>Paste your Google Sheet URLs to fetch consumption data.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Fuel Sheet URL</Label>
              <Input value={sheetUrls.fuel} onChange={e=>{setSheetUrls(s=>({...s, fuel: e.target.value})); localStorage.setItem('consumption_url_fuel', e.target.value)}} />
            </div>
            <div className="grid gap-2">
              <Label>Vehicle Master Sheet URL</Label>
              <Input value={sheetUrls.vehicle_master} onChange={e=>{setSheetUrls(s=>({...s, vehicle_master: e.target.value})); localStorage.setItem('consumption_url_vehicle_master', e.target.value)}} />
            </div>
            <div className="grid gap-2">
              <Label>Electricity Matrix Sheet URL</Label>
              <Input value={sheetUrls.electricity} onChange={e=>{setSheetUrls(s=>({...s, electricity: e.target.value})); localStorage.setItem('consumption_url_electricity', e.target.value)}} />
            </div>
            <div className="grid gap-2">
              <Label>Electricity Ledger Sheet URL</Label>
              <Input value={sheetUrls.electricity_ledger} onChange={e=>{setSheetUrls(s=>({...s, electricity_ledger: e.target.value})); localStorage.setItem('consumption_url_electricity_ledger', e.target.value)}} />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={()=>setIsSettingsOpen(false)}>Save & Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isHelpOpen} onOpenChange={setIsHelpOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Google Sheets Sync Guide</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 text-sm">
            <p>1. Open your Google Sheet.</p>
            <p>2. Click <strong>Share</strong> and set to <strong>"Anyone with the link"</strong> as Viewer.</p>
            <p>3. Copy the URL from your browser address bar.</p>
            <p>4. Paste it into the Settings here. Ensure the GID (tab ID) is correct.</p>
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Important</AlertTitle>
              <AlertDescription>The system fetches data via server-side CSV export. Ensure column headers match the expected matrix format.</AlertDescription>
            </Alert>
          </div>
          <DialogFooter><Button onClick={()=>setIsHelpOpen(false)}>Got it</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}

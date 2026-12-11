
'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Loader2, RefreshCw, Settings2, LayoutList, Search, FilterX, AlertCircle, Info, Activity, Clock, User, ChevronRight, ArrowRight, History as HistoryIcon, SearchCode, Database, Layers, Plus, Trash2, Globe, FileSpreadsheet, ArrowRightLeft, Send, QrCode, Printer, ScanLine } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { fetchCsvData, syncToGoogleSheet } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import QRCode from 'qrcode';
import { QRScanner } from '@/components/qr-scanner';

type RegistrySource = {
  id: string;
  title: string;
  url: string;
  type: 'ics' | 'par';
};

const DEFAULT_SOURCES: RegistrySource[] = [
  { id: 'default-ics', title: 'ICS Master Registry 2026', url: 'https://docs.google.com/spreadsheets/d/1-5PpervWUIfxf2Jmj2WczrZ6lxR61i0pEBy-mDaUsRM/edit?gid=303776388#gid=303776388', type: 'ics' },
  { id: 'default-par', title: 'PAR Master Registry 2026', url: 'https://docs.google.com/spreadsheets/d/1-5PpervWUIfxf2Jmj2WczrZ6lxR61i0pEBy-mDaUsRM/edit?gid=1639455471#gid=1639455471', type: 'par' },
];

const DEFAULT_LOGS_URL = 'https://docs.google.com/spreadsheets/d/1-5PpervWUIfxf2Jmj2WczrZ6lxR61i0pEBy-mDaUsRM/edit?gid=1727120521#gid=1727120521';

const LEGEND_ITEMS = [
  { label: 'LOST/MISSING', color: 'bg-[#ffcccc]', text: 'text-red-900' },
  { label: 'NO ARE ON FILE', color: 'bg-[#ffffcc]', text: 'text-yellow-900' },
  { label: 'ITEMS W/ PRS/IIRUP/SOLD', color: 'bg-[#ccffff]', text: 'text-cyan-900' },
  { label: 'FOR RECON', color: 'bg-[#ccffcc]', text: 'text-green-900' },
  { label: 'DONATION', color: 'bg-[#f3ccff]', text: 'text-purple-900' },
  { label: 'NO FOLDER', color: 'bg-[#ecd9c6]', text: 'text-amber-900' },
  { label: 'FOR VERIFICATION', color: 'bg-[#ffe6ea]', text: 'text-pink-900' },
  { label: 'PAID BY END-USER', color: 'bg-[#e6f7ff]', text: 'text-blue-900' },
  { label: 'WITH REQUEST FOR RELIEF', color: 'bg-[#f2f2f2]', text: 'text-gray-900' },
];

const COLUMNS = [
  { id: 'article', label: 'Article', group: null },
  { id: 'brand', label: 'Brand/Model', group: 'Description' },
  { id: 'serial', label: 'Serial Number', group: 'Description' },
  { id: 'particulars', label: 'Particulars', group: 'Description' },
  { id: 'are_mr', label: 'ARE/MR Number', group: 'Description' },
  { id: 'engas_v1', label: 'eNGAS V1', group: null },
  { id: 'engas_v2', label: 'eNGAS V2', group: null },
  { id: 'acq_date', label: 'Acq. Date', group: null },
  { id: 'acq_cost', label: 'Acq. Cost', group: null },
  { id: 'prop_no', label: 'Property No.', group: null },
  { id: 'classification', label: 'Classification', group: null },
  { id: 'est_life', label: 'Est. Life', group: null },
  { id: 'uom', label: 'Unit', group: null },
  { id: 'unit_value', label: 'Unit Value', group: null },
  { id: 'balance', label: 'Balance (Qty)', group: null },
  { id: 'person', label: 'Accountable Person', group: null },
  { id: 'prev_cond', label: 'Prev. Condition', group: null },
  { id: 'location', label: 'Location', group: null },
  { id: 'curr_cond', label: 'Curr. Condition', group: null },
  { id: 'supplier', label: 'Supplier', group: 'Additional Details' },
  { id: 'po_no', label: 'PO No.', group: 'Additional Details' },
  { id: 'air_ris', label: 'AIR/RIS No.', group: 'Additional Details' },
];

const splitRow = (row: string) => {
  const result = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < row.length; i++) {
    const char = row[i];
    if (char === '"') inQuotes = !inQuotes;
    else if (char === ',' && !inQuotes) {
      result.push(cell.trim().replace(/^"|"$/g, ''));
      cell = '';
    } else cell += char;
  }
  result.push(cell.trim().replace(/^"|"$/g, ''));
  return result;
};

export default function InventoryPrototypePage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('ics');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [auditQuery, setAuditQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 25;
  
  const [sources, setSources] = useState<RegistrySource[]>([]);
  const [logsUrl, setLogsUrl] = useState(DEFAULT_LOGS_URL);
  
  const [selectedIcsSourceId, setSelectedIcsSourceId] = useState<string>('');
  const [selectedParSourceId, setSelectedParSourceId] = useState<string>('');

  const [registryData, setRegistryData] = useState<Record<string, string[][]>>({});
  const [logsData, setLogsData] = useState<string[][]>([]);
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(new Set(COLUMNS.map(c => c.id)));

  const [transferTarget, setTransferTarget] = useState<{ row: string[], sourceId: string } | null>(null);
  const [isTransferDialogOpen, setIsTransferDialogOpen] = useState(false);
  const [transferDestId, setTransferDestId] = useState<string>('');
  const [isTransferring, setIsTransferring] = useState(false);

  const [qrTarget, setQrTarget] = useState<{ row: string[], title: string } | null>(null);
  const [isQrDialogOpen, setIsQrDialogOpen] = useState(false);
  const [generatedQr, setGeneratedQr] = useState<string>('');
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  useEffect(() => {
    const savedSources = localStorage.getItem('prototype_sources');
    const savedLogsUrl = localStorage.getItem('prototype_logs_url');
    
    const initialSources = savedSources ? JSON.parse(savedSources) : DEFAULT_SOURCES;
    setSources(initialSources);
    setLogsUrl(savedLogsUrl || DEFAULT_LOGS_URL);
    
    const firstIcs = initialSources.find((s: any) => s.type === 'ics');
    const firstPar = initialSources.find((s: any) => s.type === 'par');
    if (firstIcs) setSelectedIcsSourceId(firstIcs.id);
    if (firstPar) setSelectedParSourceId(firstPar.id);
  }, []);

  const getExportUrl = (rawUrl: string) => {
    if (!rawUrl) return null;
    try {
      const spreadsheetIdMatch = rawUrl.match(/\/d\/([a-zA-Z0-9-_]+)/);
      const gidMatch = rawUrl.match(/gid=([0-9]+)/);
      if (!spreadsheetIdMatch) return null;
      return `https://docs.google.com/spreadsheets/d/${spreadsheetIdMatch[1]}/export?format=csv&gid=${gidMatch ? gidMatch[1] : '0'}`;
    } catch (e) { return null; }
  };

  const fetchData = useCallback(async (sourceId: string, manual = false) => {
    const source = sources.find(s => s.id === sourceId);
    if (!source) return;

    if (manual) setIsRefreshing(true);
    else setIsLoading(true);

    const exportUrl = getExportUrl(source.url);
    if (!exportUrl) {
      setIsLoading(false);
      setIsRefreshing(false);
      return;
    }

    try {
      const result = await fetchCsvData(exportUrl);
      if (result.error) throw new Error(result.error);
      
      const lines = result.data!.split(/\r?\n/).filter(l => l.trim() !== '');
      if (lines.length === 0) throw new Error('Spreadsheet is empty.');

      let dataStartIdx = 0;
      for (let i = 0; i < Math.min(lines.length, 20); i++) {
          if (lines[i].toUpperCase().includes('ARTICLE')) {
              dataStartIdx = i + 1; 
              break;
          }
      }

      const rows = lines.slice(dataStartIdx)
          .map(line => splitRow(line))
          .filter(row => {
            const firstCell = (row[0] || '').trim();
            const secondCell = (row[1] || '').trim();
            if (firstCell === '1' && secondCell === '2') return false;
            if (firstCell === 'ARTICLE' || firstCell === '') return false;
            return true;
          });

      setRegistryData(prev => ({ ...prev, [sourceId]: rows }));
      
      if (manual) toast({ title: 'Sync Successful', description: `Loaded: ${source.title}` });
    } catch (err: any) {
      if (manual) toast({ variant: 'destructive', title: 'Sync Failed', description: err.message });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [sources, toast]);

  const fetchLogs = useCallback(async () => {
    if (!logsUrl) return;
    const exportUrl = getExportUrl(logsUrl);
    if (!exportUrl) return;

    try {
      const result = await fetchCsvData(exportUrl);
      if (result.error) return;
      const lines = result.data!.split(/\r?\n/).filter(l => l.trim() !== '');
      if (lines.length > 1) {
          const rows = lines.slice(1).map(line => splitRow(line));
          setLogsData(rows);
      }
    } catch (e) {}
  }, [logsUrl]);

  useEffect(() => {
    if (activeTab === 'ics' && selectedIcsSourceId && !registryData[selectedIcsSourceId]) {
      fetchData(selectedIcsSourceId);
    } else if (activeTab === 'par' && selectedParSourceId && !registryData[selectedParSourceId]) {
      fetchData(selectedParSourceId);
    } else if (activeTab === 'audit') {
      sources.forEach(source => {
        if (!registryData[source.id]) fetchData(source.id);
      });
    }
    
    if (logsData.length === 0) fetchLogs();
  }, [activeTab, selectedIcsSourceId, selectedParSourceId, fetchData, registryData, logsData.length, fetchLogs, sources]);

  const currentSourceId = activeTab === 'ics' ? selectedIcsSourceId : selectedParSourceId;
  const currentRows = registryData[currentSourceId] || [];

  const filteredRows = useMemo(() => {
    if (!searchQuery) return currentRows;
    const q = searchQuery.toLowerCase();
    return currentRows.filter(row => 
      row.some(cell => (cell || '').toLowerCase().includes(q))
    );
  }, [currentRows, searchQuery]);

  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredRows.slice(start, start + itemsPerPage);
  }, [filteredRows, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(filteredRows.length / itemsPerPage);

  const toggleColumn = (columnId: string) => {
    const next = new Set(visibleColumns);
    if (next.has(columnId)) next.delete(columnId);
    else next.add(columnId);
    setVisibleColumns(next);
  };

  const handlePageChange = (val: string) => {
    const p = parseInt(val);
    if (p >= 1 && p <= totalPages) setCurrentPage(p);
  };

  const getGroupSpan = (groupName: string) => {
      return COLUMNS.filter(c => c.group === groupName && visibleColumns.has(c.id)).length;
  };

  const recentLogs = useMemo(() => {
      return logsData.slice(0, 10).map((row, idx) => ({
          id: idx,
          timestamp: row[0] || 'Unknown Time',
          user: row[1] || 'System',
          action: row[2] || 'Modified Record',
          details: row[3] || '',
          prevValue: row[4] || '',
          newValue: row[5] || ''
      }));
  }, [logsData]);

  const globalAuditResults = useMemo(() => {
    if (!auditQuery || auditQuery.length < 2) return [];
    const q = auditQuery.toLowerCase();
    
    const results: { source: string, row: string[] }[] = [];
    
    sources.forEach(source => {
        const rows = registryData[source.id] || [];
        rows.forEach(row => {
            if (row.some(cell => (cell || '').toLowerCase().includes(q))) {
                results.push({ source: source.title, row });
            }
        });
    });
    
    return results;
  }, [sources, registryData, auditQuery]);

  const auditStats = useMemo(() => {
      return {
          total: globalAuditResults.length,
          matchesPerSource: sources.map(s => ({
              title: s.title,
              count: globalAuditResults.filter(r => r.source === s.title).length
          })).filter(s => s.count > 0)
      };
  }, [globalAuditResults, sources]);

  const handleAddSource = () => {
    const newSource: RegistrySource = {
      id: `src-${Date.now()}`,
      title: 'New Registry',
      url: '',
      type: 'ics'
    };
    const nextSources = [...sources, newSource];
    setSources(nextSources);
    localStorage.setItem('prototype_sources', JSON.stringify(nextSources));
  };

  const handleRemoveSource = (id: string) => {
    const nextSources = sources.filter(s => s.id !== id);
    setSources(nextSources);
    localStorage.setItem('prototype_sources', JSON.stringify(nextSources));
  };

  const handleUpdateSource = (id: string, field: keyof RegistrySource, value: string) => {
    const nextSources = sources.map(s => s.id === id ? { ...s, [field]: value } : s);
    setSources(nextSources);
    localStorage.setItem('prototype_sources', JSON.stringify(nextSources));
  };

  const handleTransferSubmit = async () => {
    if (!transferTarget || !transferDestId) return;
    
    const source = sources.find(s => s.id === transferTarget.sourceId);
    const dest = sources.find(s => s.id === transferDestId);
    
    if (!source || !dest) return;

    setIsTransferring(true);
    
    const identifier = transferTarget.row[9] || transferTarget.row[0];

    const transferPayload = {
        action: 'TRANSFER',
        sourceSheetName: source.title,
        destSheetName: dest.title,
        identifier: identifier,
        rowData: transferTarget.row
    };

    try {
        const result = await syncToGoogleSheet(logsUrl, transferPayload);
        if (result.error) throw new Error(result.error);
        
        toast({ title: 'Transfer Successful', description: `${transferTarget.row[0]} moved to ${dest.title}` });
        
        await fetchData(source.id, false);
        await fetchData(dest.id, false);
        await fetchLogs();
        
        setIsTransferDialogOpen(false);
        setTransferTarget(null);
    } catch (e: any) {
        toast({ variant: 'destructive', title: 'Transfer Failed', description: 'Ensure your Web App Script is updated.' });
    } finally {
        setIsTransferring(false);
    }
  };

  const handleShowQr = async (row: string[]) => {
    const baseUrl = window.location.origin;
    const params = new URLSearchParams({
        article: row[0] || 'N/A',
        brand: row[1] || 'N/A',
        serial: row[2] || 'N/A',
        prop: row[9] || 'N/A',
        person: row[15] || 'N/A',
        office: activeTab === 'ics' ? 'GENERAL SERVICES OFFICE' : 'PROPERTY OFFICE',
        par: row[4] || 'N/A',
        date: row[7] || 'N/A',
        amount: row[8] || '0.00',
    });
    // Link QR code to the public professional tag route
    const url = `${baseUrl}/public/property-tag?${params.toString()}`;

    try {
        const qrDataUrl = await QRCode.toDataURL(url, { width: 400, margin: 2 });
        setGeneratedQr(qrDataUrl);
        setQrTarget({ row, title: row[0] || 'Inventory Item' });
        setIsQrDialogOpen(true);
    } catch (err) {
        toast({ variant: 'destructive', title: 'QR Generation Failed' });
    }
  };

  const RegistryTable = ({ rows, title, showSource = false, sourceId }: { rows: any[], title: string, showSource?: boolean, sourceId?: string }) => {
    const isAudit = showSource;
    
    return (
        <Card className="shadow-lg border-none overflow-hidden">
        <CardHeader className="bg-primary/5 pb-4 border-b">
            <div className="text-center space-y-1">
            <CardTitle className="text-sm font-bold uppercase tracking-widest">{title}</CardTitle>
            <p className="text-xs font-semibold">CITY ACCOUNTANT'S OFFICE</p>
            <p className="text-[10px] text-muted-foreground">Master Registry Audit View</p>
            </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
            {isLoading ? (
            <div className="flex flex-col items-center justify-center py-24 gap-4">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground font-medium">Synchronizing records...</p>
            </div>
            ) : rows.length > 0 ? (
            <Table className="text-[10px] border-collapse border-b">
                <TableHeader>
                <TableRow className="bg-muted/50 h-10 border-b">
                    {!isAudit && <TableHead rowSpan={2} className="border-r text-center font-bold uppercase min-w-[60px] bg-accent/5">QR</TableHead>}
                    {!isAudit && <TableHead rowSpan={2} className="border-r text-center font-bold uppercase min-w-[60px] bg-accent/5">Transfer</TableHead>}
                    {isAudit && <TableHead rowSpan={2} className="border-r text-center font-bold uppercase min-w-[120px] bg-accent/10">Registry Source</TableHead>}
                    {visibleColumns.has('article') && <TableHead rowSpan={2} className="border-r text-center font-bold uppercase min-w-[120px]">Article</TableHead>}
                    {getGroupSpan('Description') > 0 && <TableHead colSpan={getGroupSpan('Description')} className="border-r text-center font-bold uppercase">Description</TableHead>}
                    {visibleColumns.has('engas_v1') && <TableHead rowSpan={2} className="border-r text-center font-bold uppercase leading-none min-w-[100px]">eNGAS Property Number (V1)</TableHead>}
                    {visibleColumns.has('engas_v2') && <TableHead rowSpan={2} className="border-r text-center font-bold uppercase leading-none min-w-[100px]">eNGAS Property Number (V2)</TableHead>}
                    {visibleColumns.has('acq_date') && <TableHead rowSpan={2} className="border-r text-center font-bold uppercase leading-none">Acquisition Date</TableHead>}
                    {visibleColumns.has('acq_cost') && <TableHead rowSpan={2} className="border-r text-center font-bold uppercase leading-none">Acquisition Cost</TableHead>}
                    {visibleColumns.has('prop_no') && <TableHead rowSpan={2} className="border-r text-center font-bold uppercase leading-none">Property No.</TableHead>}
                    {visibleColumns.has('classification') && <TableHead rowSpan={2} className="border-r text-center font-bold uppercase leading-none">Classification</TableHead>}
                    {visibleColumns.has('est_life') && <TableHead rowSpan={2} className="border-r text-center font-bold uppercase leading-none">Est. Useful Life</TableHead>}
                    {visibleColumns.has('uom') && <TableHead rowSpan={2} className="border-r text-center font-bold uppercase leading-none">Unit of Measure</TableHead>}
                    {visibleColumns.has('unit_value') && <TableHead rowSpan={2} className="border-r text-center font-bold uppercase leading-none">Unit Value</TableHead>}
                    {visibleColumns.has('balance') && <TableHead rowSpan={2} className="border-r text-center font-bold uppercase leading-none">Balance per Card (Qty)</TableHead>}
                    {visibleColumns.has('person') && <TableHead rowSpan={2} className="border-r text-center font-bold uppercase leading-none">Accountable Person</TableHead>}
                    {visibleColumns.has('prev_cond') && <TableHead rowSpan={2} className="border-r text-center font-bold uppercase leading-none">Previous Condition</TableHead>}
                    {visibleColumns.has('location') && <TableHead rowSpan={2} className="border-r text-center font-bold uppercase leading-none">Location/Whereabouts</TableHead>}
                    {visibleColumns.has('curr_cond') && <TableHead rowSpan={2} className="border-r text-center font-bold uppercase leading-none">Current Condition</TableHead>}
                    {getGroupSpan('Additional Details') > 0 && <TableHead colSpan={getGroupSpan('Additional Details')} className="border-r text-center font-bold uppercase">Additional Details</TableHead>}
                </TableRow>
                <TableRow className="bg-muted/30 h-8 border-b">
                    {visibleColumns.has('brand') && <TableHead className="border-r text-center font-bold uppercase text-[9px] min-w-[100px]">Brand / Model</TableHead>}
                    {visibleColumns.has('serial') && <TableHead className="border-r text-center font-bold uppercase text-[9px] min-w-[100px]">Serial Number</TableHead>}
                    {visibleColumns.has('particulars') && <TableHead className="border-r text-center font-bold uppercase text-[9px] min-w-[150px]">Particulars</TableHead>}
                    {visibleColumns.has('are_mr') && <TableHead className="border-r text-center font-bold uppercase text-[9px] min-w-[100px]">ARE/MR Number</TableHead>}
                    {visibleColumns.has('supplier') && <TableHead className="border-r text-center font-bold uppercase text-[9px] min-w-[120px]">Supplier</TableHead>}
                    {visibleColumns.has('po_no') && <TableHead className="border-r text-center font-bold uppercase text-[9px] min-w-[80px]">PO No.</TableHead>}
                    {visibleColumns.has('air_ris') && <TableHead className="border-r text-center font-bold uppercase text-[9px] min-w-[80px]">AIR/RIS No.</TableHead>}
                </TableRow>
                </TableHeader>
                <TableBody>
                {rows.map((dataItem, rIdx) => {
                    const row = isAudit ? dataItem.row : dataItem;
                    const rowSource = isAudit ? dataItem.source : null;
                    const isLost = (row[0] || '').toUpperCase().includes('LOST') || (row[18] || '').toUpperCase().includes('LOST');
                    
                    return (
                    <TableRow key={rIdx} className={cn("hover:bg-muted/50 h-10 border-b transition-colors", isLost && "bg-[#ffcccc]/40")}>
                        {!isAudit && (
                            <TableCell className="border-r text-center p-1">
                                <button 
                                    className="p-1 text-primary hover:text-primary/80 hover:bg-primary/10 rounded-md transition-colors"
                                    onClick={() => handleShowQr(row)}
                                    title="View Property Tag QR"
                                >
                                    <QrCode className="h-4 w-4" />
                                </button>
                            </TableCell>
                        )}
                        {!isAudit && (
                            <TableCell className="border-r text-center p-1">
                                <button 
                                    className="p-1 text-accent hover:text-accent/80 hover:bg-accent/10 rounded-md transition-colors"
                                    onClick={() => { setTransferTarget({ row, sourceId: sourceId! }); setIsTransferDialogOpen(true); }}
                                    title="Transfer Asset"
                                >
                                    <ArrowRightLeft className="h-4 w-4" />
                                </button>
                            </TableCell>
                        )}
                        {isAudit && (
                            <TableCell className="border-r text-center font-bold">
                                <Badge variant="outline" className="text-[9px] px-1 py-0 border-primary/40 text-primary bg-primary/5 uppercase">
                                    {rowSource}
                                </Badge>
                            </TableCell>
                        )}
                        {visibleColumns.has('article') && <TableCell className="border-r font-semibold uppercase">{row[0] || '-'}</TableCell>}
                        {visibleColumns.has('brand') && <TableCell className="border-r uppercase">{row[1] || '-'}</TableCell>}
                        {visibleColumns.has('serial') && <TableCell className="border-r font-mono text-[9px]">{row[2] || '-'}</TableCell>}
                        {visibleColumns.has('particulars') && <TableCell className="border-r italic text-[9px] leading-tight max-w-[200px] whitespace-normal">{row[3] || '-'}</TableCell>}
                        {visibleColumns.has('are_mr') && <TableCell className="border-r font-mono text-red-400 text-[9px]">{row[4] || '-'}</TableCell>}
                        {visibleColumns.has('engas_v1') && <TableCell className="border-r font-mono text-[9px]">{row[5] || '-'}</TableCell>}
                        {visibleColumns.has('engas_v2') && <TableCell className="border-r font-mono text-[9px]">{row[6] || '-'}</TableCell>}
                        {visibleColumns.has('acq_date') && <TableCell className="border-r text-center">{row[7] || '-'}</TableCell>}
                        {visibleColumns.has('acq_cost') && <TableCell className="border-r text-right font-mono">{row[8] || '-'}</TableCell>}
                        {visibleColumns.has('prop_no') && <TableCell className="border-r text-center font-mono">{row[9] || '-'}</TableCell>}
                        {visibleColumns.has('classification') && <TableCell className="border-r text-center font-mono text-[9px]">{row[10] || '-'}</TableCell>}
                        {visibleColumns.has('est_life') && <TableCell className="border-r text-center">{row[11] || '-'}</TableCell>}
                        {visibleColumns.has('uom') && <TableCell className="border-r text-center">{row[12] || '-'}</TableCell>}
                        {visibleColumns.has('unit_value') && <TableCell className="border-r text-right font-mono">{row[13] || '-'}</TableCell>}
                        {visibleColumns.has('balance') && <TableCell className="border-r text-center font-bold">{row[14] || '-'}</TableCell>}
                        {visibleColumns.has('person') && <TableCell className="border-r font-medium">{row[15] || '-'}</TableCell>}
                        {visibleColumns.has('prev_cond') && <TableCell className="border-r text-[9px] leading-tight max-w-[150px] whitespace-normal">{row[16] || '-'}</TableCell>}
                        {visibleColumns.has('location') && <TableCell className="border-r text-[9px] leading-tight max-w-[120px] whitespace-normal">{row[17] || '-'}</TableCell>}
                        {visibleColumns.has('curr_cond') && <TableCell className="border-r text-[9px]">{row[18] || '-'}</TableCell>}
                        {visibleColumns.has('supplier') && <TableCell className="border-r uppercase text-[9px]">{row[19] || '-'}</TableCell>}
                        {visibleColumns.has('po_no') && <TableCell className="border-r text-center font-mono">{row[20] || '-'}</TableCell>}
                        {visibleColumns.has('air_ris') && <TableCell className="border-r text-center font-mono">{row[21] || '-'}</TableCell>}
                    </TableRow>
                    );
                })}
                </TableBody>
            </Table>
            ) : (
            <div className="flex flex-col items-center justify-center py-20 border-2 border-dashed rounded-lg m-6 text-muted-foreground text-center">
                <AlertCircle className="h-10 w-10 mb-2 opacity-20" />
                <p className="font-medium">{isAudit ? "Enter a parameter to scan all sources." : "No master records found."}</p>
                <p className="text-xs">Select a registry source or ensure URLs are correct in Settings.</p>
            </div>
            )}
        </CardContent>
        {!isAudit && filteredRows.length > 0 && (
            <CardFooter className="flex flex-col sm:flex-row items-center justify-end p-4 border-t bg-muted/10 gap-4">
            <div className="flex items-center gap-2">
                <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))} 
                disabled={currentPage === 1}
                className="text-muted-foreground hover:text-foreground font-medium"
                >
                Prev
                </Button>
                <Input 
                type="number" 
                min={1} 
                max={totalPages} 
                className="w-12 h-8 text-center font-semibold bg-background border-muted rounded-md focus-visible:ring-offset-0 focus-visible:ring-primary/50 text-xs" 
                value={currentPage} 
                onChange={(e) => handlePageChange(e.target.value)} 
                />
                <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} 
                disabled={currentPage === totalPages}
                className="text-muted-foreground hover:text-foreground font-medium"
                >
                Next
                </Button>
            </div>
            </CardFooter>
        )}
        </Card>
    );
  };

  const currentIcsSource = sources.find(s => s.id === selectedIcsSourceId);
  const currentParSource = sources.find(s => s.id === selectedParSourceId);

  return (
    <main className="flex flex-1 flex-col gap-4 p-4 md:p-8 max-w-full overflow-hidden">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold font-headline">Inventory Prototype</h1>
          <p className="text-sm text-muted-foreground mt-1">Audit-ready master registry and row transfer trace tool.</p>
        </div>
        <div className="flex flex-wrap gap-2 w-full md:w-auto">
          <Button variant="outline" size="sm" onClick={() => setIsScannerOpen(true)} className="gap-2 flex-1 md:flex-none">
            <ScanLine className="h-4 w-4" /> Scan QR
          </Button>
          <Button variant="outline" size="sm" onClick={() => setIsSettingsOpen(true)} className="gap-2 flex-1 md:flex-none">
            <Settings2 className="h-4 w-4" /> Source Manager
          </Button>
          <Button size="sm" onClick={() => fetchData(currentSourceId, true)} disabled={isRefreshing || !currentSourceId} className="gap-2 flex-1 md:flex-none">
            <RefreshCw className={cn("h-4 w-4", isRefreshing && "animate-spin")} /> Sync Current
          </Button>
        </div>
      </div>

      <Card className="bg-primary/5 border-primary/20 overflow-hidden shadow-md">
          <div className="flex items-center px-6 py-3 bg-primary/10 border-b border-primary/20">
              <HistoryIcon className="h-5 w-5 text-primary mr-3" />
              <span className="text-xs font-bold uppercase tracking-widest text-primary">Live Activity Feed</span>
              <div className="ml-auto flex items-center gap-4">
                  <Badge variant="outline" className="bg-background text-[10px] gap-1 px-2 py-0.5">
                    <Clock className="h-3 w-3" /> Real-time Logs
                  </Badge>
              </div>
          </div>
          <ScrollArea className="w-full">
            <div className="flex items-center gap-6 px-6 py-6 min-w-max">
                {recentLogs.length > 0 ? recentLogs.map((log) => (
                    <div key={log.id} className="flex flex-col gap-3 shrink-0 group min-w-[320px]">
                        <div className="bg-background border rounded-lg p-4 shadow-sm transition-all group-hover:border-primary/50 group-hover:shadow-md">
                            <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                                        <User className="h-4 w-4 text-primary" />
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-xs font-bold leading-tight">{log.user}</span>
                                        <span className="text-[10px] text-muted-foreground leading-tight">{log.timestamp}</span>
                                    </div>
                                </div>
                                <Badge variant="secondary" className="text-[9px] uppercase font-bold px-2 py-0">{log.action}</Badge>
                            </div>
                            <div className="space-y-2 text-[11px]">
                                <p className="font-semibold truncate max-w-[200px]">{log.details}</p>
                                {(log.prevValue || log.newValue) && (
                                    <div className="flex items-center gap-3 bg-muted/30 p-2 rounded border border-dashed mt-2">
                                        <div className="flex-1 min-w-0">
                                            <span className="text-[8px] uppercase font-bold text-muted-foreground block">Prev</span>
                                            <span className="text-[10px] text-red-600/70 truncate block">{log.prevValue || '—'}</span>
                                        </div>
                                        <ArrowRight className="h-3 w-3 text-muted-foreground" />
                                        <div className="flex-1 min-w-0">
                                            <span className="text-[8px] uppercase font-bold text-primary block">New</span>
                                            <span className="text-[10px] text-green-700 font-bold truncate block">{log.newValue || '—'}</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )) : (
                    <div className="flex flex-col items-center justify-center w-full py-6 text-muted-foreground opacity-60">
                        <Loader2 className="h-6 w-6 animate-spin mb-2" />
                        <p className="text-sm font-medium">Synchronizing system logs...</p>
                    </div>
                )}
            </div>
          </ScrollArea>
      </Card>

      <Card className="bg-muted/30 border-dashed">
          <CardContent className="p-4">
              <div className="flex flex-wrap gap-2 justify-center">
                  {LEGEND_ITEMS.map((item, idx) => (
                      <div key={idx} className={cn("px-3 h-6 rounded flex items-center justify-center text-[9px] font-bold shadow-sm border", item.color, item.text)}>
                          {item.label}
                      </div>
                  ))}
              </div>
          </CardContent>
      </Card>

      <Tabs defaultValue="ics" value={activeTab} onValueChange={(v) => { setActiveTab(v); setCurrentPage(1); setSearchQuery(''); }} className="w-full">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
          <TabsList className="grid grid-cols-3 w-full lg:w-[540px]">
            <TabsTrigger value="ics">ICS Registries</TabsTrigger>
            <TabsTrigger value="par">PAR Registries</TabsTrigger>
            <TabsTrigger value="audit" className="gap-2"><SearchCode className="h-4 w-4" /> Global Audit</TabsTrigger>
          </TabsList>
          
          <div className="flex flex-wrap w-full lg:w-auto gap-2">
            {activeTab !== 'audit' && (
                <div className="relative flex-1 lg:w-[250px]">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="Search within sheet..." className="pl-8 h-9" value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }} />
                </div>
            )}
            
            {activeTab === 'audit' && (
                <div className="relative flex-1 lg:w-[350px]">
                    <Globe className="absolute left-2.5 top-2.5 h-4 w-4 text-primary" />
                    <Input placeholder="Cross-Sheet Parameter Trace..." className="pl-8 h-9 border-primary/40" value={auditQuery} onChange={(e) => setAuditQuery(e.target.value)} />
                </div>
            )}
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2 h-9"><LayoutList className="h-4 w-4" /> Columns</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 h-[400px] overflow-y-auto">
                <DropdownMenuLabel>Column Visibility</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {COLUMNS.map((col) => (
                  <DropdownMenuCheckboxItem key={col.id} checked={visibleColumns.has(col.id)} onCheckedChange={() => toggleColumn(col.id)} onSelect={(e) => e.preventDefault()}>
                    {col.label}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            
            <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => { setSearchQuery(''); setAuditQuery(''); setCurrentPage(1); }}><FilterX className="h-4 w-4"/></Button>
          </div>
        </div>

        <TabsContent value="ics" className="mt-0 space-y-4">
          <div className="flex flex-col sm:flex-row items-center gap-4 bg-primary/5 p-4 rounded-lg border border-primary/10">
              <div className="flex items-center gap-3 flex-1">
                  <div className="bg-primary/20 p-2 rounded-full">
                    <FileSpreadsheet className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                      <Label className="text-[10px] uppercase font-bold text-muted-foreground">Select Sheet Title</Label>
                      <Select value={selectedIcsSourceId} onValueChange={(v) => { setSelectedIcsSourceId(v); setCurrentPage(1); }}>
                          <SelectTrigger className="w-[280px] h-9 bg-background mt-0.5">
                              <SelectValue placeholder="Pick a registry workbook..." />
                          </SelectTrigger>
                          <SelectContent>
                              {sources.filter(s => s.type === 'ics').map(source => (
                                  <SelectItem key={source.id} value={source.id}>{source.title}</SelectItem>
                              ))}
                              {sources.filter(s => s.type === 'ics').length === 0 && <SelectItem value="none" disabled>No ICS sources added</SelectItem>}
                          </SelectContent>
                      </Select>
                  </div>
              </div>
              <div className="text-right">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">Current Audit View</p>
                  <p className="text-sm font-bold text-primary">{currentIcsSource?.title || 'No Source Selected'}</p>
              </div>
          </div>
          <RegistryTable rows={paginatedRows} title="Report on Physical Count of ICS or Semi-Expendable Items" sourceId={selectedIcsSourceId} />
        </TabsContent>

        <TabsContent value="par" className="mt-0 space-y-4">
          <div className="flex flex-col sm:flex-row items-center gap-4 bg-accent/5 p-4 rounded-lg border border-accent/10">
              <div className="flex items-center gap-3 flex-1">
                  <div className="bg-accent/20 p-2 rounded-full">
                    <FileSpreadsheet className="h-5 w-5 text-accent" />
                  </div>
                  <div>
                      <Label className="text-[10px] uppercase font-bold text-muted-foreground">Select Sheet Title</Label>
                      <Select value={selectedParSourceId} onValueChange={(v) => { setSelectedParSourceId(v); setCurrentPage(1); }}>
                          <SelectTrigger className="w-[280px] h-9 bg-background mt-0.5">
                              <SelectValue placeholder="Pick a registry workbook..." />
                          </SelectTrigger>
                          <SelectContent>
                              {sources.filter(s => s.type === 'par').map(source => (
                                  <SelectItem key={source.id} value={source.id}>{source.title}</SelectItem>
                              ))}
                              {sources.filter(s => s.type === 'par').length === 0 && <SelectItem value="none" disabled>No PAR sources added</SelectItem>}
                          </SelectContent>
                      </Select>
                  </div>
              </div>
              <div className="text-right">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">Current Audit View</p>
                  <p className="text-sm font-bold text-accent">{currentParSource?.title || 'No Source Selected'}</p>
              </div>
          </div>
          <RegistryTable rows={paginatedRows} title="Report on Physical Count of Property, Plant and Equipment (PAR)" sourceId={selectedParSourceId} />
        </TabsContent>

        <TabsContent value="audit" className="mt-0">
            <div className="space-y-4">
                {auditQuery && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                        <Card className="bg-primary/5 border-primary/20">
                            <CardContent className="p-4 flex items-center justify-between">
                                <div className="space-y-1">
                                    <p className="text-[10px] font-bold text-primary uppercase">Total Workbook Matches</p>
                                    <p className="text-2xl font-bold">{auditStats.total}</p>
                                </div>
                                <SearchCode className="h-8 w-8 text-primary/20" />
                            </CardContent>
                        </Card>
                        {auditStats.matchesPerSource.map((s, idx) => (
                            <Card key={idx} className="bg-muted/50 border-dashed">
                                <CardContent className="p-4 flex items-center justify-between">
                                    <div className="space-y-1">
                                        <p className="text-[10px] font-bold text-muted-foreground uppercase truncate max-w-[120px]">{s.title}</p>
                                        <p className="text-xl font-bold">{s.count}</p>
                                    </div>
                                    <Layers className="h-6 w-6 text-muted-foreground/30" />
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
                <RegistryTable rows={globalAuditResults} title="Unified Global Audit: Cross-Source Parameter Trace" showSource />
            </div>
        </TabsContent>
      </Tabs>

      <Dialog open={isTransferDialogOpen} onOpenChange={setIsTransferDialogOpen}>
        <DialogContent className="sm:max-w-md">
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><ArrowRightLeft className="h-5 w-5 text-accent"/> Transfer Asset</DialogTitle>
                <DialogDescription>
                    Move <strong>{transferTarget?.row[0]}</strong> to another linked registry in your workbook.
                </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                    <Label className="text-xs uppercase font-bold text-muted-foreground">Select Destination Sheet</Label>
                    <Select value={transferDestId} onValueChange={setTransferDestId}>
                        <SelectTrigger className="bg-background">
                            <SelectValue placeholder="Pick a registry..." />
                        </SelectTrigger>
                        <SelectContent>
                            {sources.filter(s => s.id !== transferTarget?.sourceId).map(source => (
                                <SelectItem key={source.id} value={source.id}>
                                    <span className="flex items-center gap-2">
                                        <Badge variant="outline" className="text-[8px] px-1 h-4">{source.type.toUpperCase()}</Badge>
                                        {source.title}
                                    </span>
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="p-3 bg-muted/30 rounded-lg border border-dashed space-y-2">
                    <div className="flex justify-between text-[10px]">
                        <span className="text-muted-foreground">Property No:</span>
                        <span className="font-bold">{transferTarget?.row[9] || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between text-[10px]">
                        <span className="text-muted-foreground">Serial No:</span>
                        <span className="font-bold">{transferTarget?.row[2] || 'N/A'}</span>
                    </div>
                </div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => setIsTransferDialogOpen(false)} disabled={isTransferring}>Cancel</Button>
                <Button onClick={handleTransferSubmit} disabled={isTransferring || !transferDestId} className="gap-2 min-w-[120px]">
                    {isTransferring ? <Loader2 className="h-4 w-4 animate-spin"/> : <Send className="h-4 w-4" />}
                    Confirm Move
                </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isQrDialogOpen} onOpenChange={setIsQrDialogOpen}>
        <DialogContent className="sm:max-w-md">
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><QrCode className="h-5 w-5 text-primary"/> Item Identity QR</DialogTitle>
                <DialogDescription>
                    Official Property Tag for: <strong>{qrTarget?.title}</strong>
                </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col items-center gap-6 py-6">
                <div className="p-4 bg-white rounded-xl shadow-inner border-2 border-primary/20">
                    {generatedQr ? (
                        <img src={generatedQr} alt="Item QR Code" className="w-64 h-64 object-contain" />
                    ) : (
                        <Loader2 className="h-64 w-64 animate-spin text-muted-foreground" />
                    )}
                </div>
                <div className="grid grid-cols-2 gap-x-8 gap-y-2 w-full text-[11px] bg-muted/30 p-4 rounded-lg border border-dashed">
                    <div className="space-y-1">
                        <Label className="text-[9px] uppercase text-muted-foreground font-bold">Article</Label>
                        <p className="font-semibold truncate">{qrTarget?.row[0] || 'N/A'}</p>
                    </div>
                    <div className="space-y-1">
                        <Label className="text-[9px] uppercase text-muted-foreground font-bold">Serial No</Label>
                        <p className="font-mono truncate">{qrTarget?.row[2] || 'N/A'}</p>
                    </div>
                    <div className="space-y-1">
                        <Label className="text-[9px] uppercase text-muted-foreground font-bold">Property No</Label>
                        <p className="font-mono truncate">{qrTarget?.row[9] || 'N/A'}</p>
                    </div>
                    <div className="space-y-1">
                        <Label className="text-[9px] uppercase text-muted-foreground font-bold">Accountable</Label>
                        <p className="font-semibold truncate">{qrTarget?.row[15] || 'N/A'}</p>
                    </div>
                </div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => setIsQrDialogOpen(false)}>Close</Button>
                <Button onClick={() => window.print()} className="gap-2">
                    <Printer className="h-4 w-4" /> Print QR
                </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
        <DialogContent className="sm:max-w-[700px] h-[90vh] flex flex-col overflow-hidden">
          <DialogHeader className="flex-none">
            <DialogTitle>Source Manager</DialogTitle>
            <DialogDescription>Add or remove Google Sheet registries from your auditing workbook.</DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-hidden">
            <ScrollArea className="h-full pr-4">
              <div className="space-y-6 py-4">
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <Label className="font-bold text-primary uppercase tracking-tighter text-xs">Registry Sources</Label>
                        <Button variant="outline" size="sm" onClick={handleAddSource} className="h-7 gap-1 text-[10px]"><Plus className="h-3 w-3"/> Add New Link</Button>
                    </div>
                    {sources.map((source) => (
                        <div key={source.id} className="flex gap-2 items-start border p-3 rounded-lg bg-muted/20 relative group">
                            <Button variant="ghost" size="icon" className="absolute -top-2 -right-2 h-6 w-6 bg-destructive text-white rounded-full opacity-0 group-hover:opacity-100 shadow-md z-10" onClick={() => handleRemoveSource(source.id)}>
                                <Trash2 className="h-3 w-3"/>
                            </Button>
                            <div className="grid gap-3 flex-1">
                                <div className="grid grid-cols-3 gap-2">
                                    <div className="col-span-2">
                                        <Label className="text-[10px] uppercase font-bold text-muted-foreground">Title</Label>
                                        <Input value={source.title} onChange={e => handleUpdateSource(source.id, 'title', e.target.value)} className="h-8 text-xs"/>
                                    </div>
                                    <div>
                                        <Label className="text-[10px] uppercase font-bold text-muted-foreground">Type</Label>
                                        <Select value={source.type} onValueChange={(v: any) => handleUpdateSource(source.id, 'type', v)}>
                                            <SelectTrigger className="h-8 text-xs"><SelectValue/></SelectTrigger>
                                            <SelectContent><SelectItem value="ics">ICS</SelectItem><SelectItem value="par">PAR</SelectItem></SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <div>
                                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">URL</Label>
                                    <Input value={source.url} onChange={e => handleUpdateSource(source.id, 'url', e.target.value)} className="h-8 text-xs font-mono" placeholder="https://docs.google.com/spreadsheets/d/..."/>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
                
                <div className="pt-4 border-t space-y-3">
                    <Label className="font-bold text-accent uppercase tracking-tighter text-xs">Shared Activity Logs</Label>
                    <Input value={logsUrl} onChange={e => { setLogsUrl(e.target.value); localStorage.setItem('prototype_logs_url', e.target.value); }} className="h-8 text-xs bg-accent/5"/>
                    <p className="text-[10px] text-muted-foreground italic">Source for the real-time activity feed bar.</p>
                </div>
              </div>
            </ScrollArea>
          </div>

          <DialogFooter className="flex-none pt-4 border-t bg-background">
            <Button className="w-full sm:w-auto" onClick={() => { setIsSettingsOpen(false); fetchLogs(); }}>Save & Initialize Hub</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <QRScanner open={isScannerOpen} onOpenChange={setIsScannerOpen} onScanSuccess={(data) => {
          if (data.includes('public/property-tag')) {
              window.open(data, '_blank');
          } else {
              toast({ title: "Non-Tag QR", description: "This code does not point to an A.I.M property tag." });
          }
      }} />
    </main>
  );
}

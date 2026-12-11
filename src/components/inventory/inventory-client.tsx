
'use client';

import { useState, useMemo, useEffect } from 'react';
import {
  FilePenLine,
  MoreHorizontal,
  Search,
  Trash2,
  Loader2,
  QrCode,
  ScanLine,
  Printer,
  Archive,
  ArchiveRestore,
  History,
  X,
  Settings2,
  LayoutList,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { format, isValid, getYear, parse } from 'date-fns';
import QRCode from 'qrcode';

import type { InventoryItem, User } from '@/lib/types';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '../ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { PrintDialog } from './print-dialog';
import { QRScanner } from '../qr-scanner';
import { Timestamp, collection, doc, setDoc, addDoc, serverTimestamp, query, where } from 'firebase/firestore';
import { useNotification } from '@/context/notification-context';
import { useFirestore, useCollection, useUser, useDoc } from '@/firebase';
import { Checkbox } from '@/components/ui/checkbox';
import { generateInventoryReport } from '@/lib/print-utils';
import { cn } from '@/lib/utils';

const formatNumber = (val: any) => {
    if (val === undefined || val === null || val === '') return '-';
    return Number(val).toLocaleString();
};

const ALL_COLUMNS = [
  { id: 'qr_code', label: 'QR Code' },
  { id: 'id', label: 'Item ID' },
  { id: 'deadline', label: 'Deadline' },
  { id: 'deadline_instructions', label: 'Instructions' },
  { id: 'date_received', label: 'Date Received' },
  { id: 'article', label: 'Article' },
  { id: 'brand_model', label: 'Brand/Model' },
  { id: 'serial_number', label: 'Serial Number' },
  { id: 'particulars', label: 'Particulars' },
  { id: 'number', label: 'Number' },
  { id: 'engas_property_number_v1', label: 'eNGAS V1' },
  { id: 'engas_property_number_v2', label: 'eNGAS V2' },
  { id: 'acquisition_date', label: 'Acquisition Date' },
  { id: 'acquisition_cost', label: 'Acquisition Cost' },
  { id: 'property_number', label: 'Property Number' },
  { id: 'est_useful_life', label: 'Estimated Useful Life' },
  { id: 'unit_of_measure', label: 'Unit of Measure' },
  { id: 'unit_value', label: 'Unit Value' },
  { id: 'balance_per_card', label: 'Balance per Card' },
  { id: 'on_hand_per_count', label: 'On Hand per Count' },
  { id: 'short_over_qty', label: 'Shortage/Overage Qty' },
  { id: 'short_over_val', label: 'Shortage/Overage Value' },
  { id: 'responsibility_center', label: 'Responsibility Center' },
  { id: 'accountable_person', label: 'Accountable Person' },
  { id: 'prev_condition', label: 'Previous Condition' },
  { id: 'location', label: 'Location' },
  { id: 'current_condition', label: 'Current Condition' },
  { id: 'remarks', label: 'Remarks' },
  { id: 'supplier', label: 'Supplier' },
  { id: 'po_number', label: 'PO Number' },
  { id: 'air_ris_number', label: 'AIR/RIS Number' },
  { id: 'notes', label: 'Notes' },
  { id: 'jev_number', label: 'JEV Number' },
  { id: 'item_quantity', label: 'Quantity' },
];

const DEFAULT_VISIBLE_COLUMNS = [
  'qr_code',
  'id',
  'article',
  'brand_model',
  'serial_number',
  'number',
  'acquisition_cost',
  'responsibility_center',
  'accountable_person',
];

export default function InventoryClient({
  title,
  sheetType,
}: {
  title: string;
  sheetType: 'ics' | 'par' | 'inactive_ics' | 'inactive_par';
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCenter, setFilterCenter] = useState('all');
  const [filterYear, setFilterYear] = useState('all');
  const [filterPerson, setFilterPerson] = useState('all');
  const [filterArticle, setFilterArticle] = useState('all');
  const [sortBy, setSortBy] = useState('default');
  
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(new Set(DEFAULT_VISIBLE_COLUMNS));
  const [isPrintDialogOpen, setIsPrintDialogOpen] = useState(false);
  const [itemToPrint, setItemToPrint] = useState<InventoryItem[] | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(25);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  
  const [qrToPreview, setQrToPreview] = useState<{ url: string; article: string } | null>(null);
  const [isQRPreviewOpen, setIsQRPreviewOpen] = useState(false);
  
  const { user: authUser } = useUser();
  const router = useRouter();
  const { toast } = useToast();
  const { setItemCount, markAsSeen } = useNotification();
  const firestore = useFirestore();

  const isInactiveSheet = sheetType.startsWith('inactive');
  const activeSheetType = sheetType.replace('inactive_', '') as 'ics' | 'par';

  const inventoryQuery = useMemo(() => {
    if (!firestore) return null;
    return query(
      collection(firestore, 'inventory'),
      where('type', '==', activeSheetType),
      where('status', '==', isInactiveSheet ? 'inactive' : 'active')
    );
  }, [firestore, activeSheetType, isInactiveSheet]);

  // Quota optimization: fetch only current user profile
  const userRef = useMemo(() => (firestore && authUser ? doc(firestore, 'users', authUser.uid) : null), [firestore, authUser]);
  const { data: currentUser, isLoading: isProfileLoading } = useDoc<User>(userRef);

  const { data: items, isLoading: isInventoryLoading } = useCollection<InventoryItem>(inventoryQuery);
  const isLoading = isInventoryLoading || isProfileLoading;

  useEffect(() => {
    if (items) {
      setItemCount(sheetType, items.length);
      markAsSeen(sheetType);
    }
  }, [items, sheetType, setItemCount, markAsSeen]);

  const canPerformActions = currentUser?.role !== 'View Only';
  const isAdminOrDev = currentUser?.role === 'Admin' || currentUser?.role === 'Developer';
  
  const safeParseDate = (dateInput: any): Date | null => {
    if (!dateInput) return null;
    if (dateInput instanceof Timestamp) return dateInput.toDate();
    if (typeof dateInput === 'string') {
        const parsed = new Date(dateInput);
        if (isValid(parsed)) return parsed;
        const formatParsed = parse(dateInput, 'MM/dd/yyyy', new Date());
        return isValid(formatParsed) ? formatParsed : null;
    }
    return null;
  };

  const formatDate = (dateValue: any) => {
    const date = safeParseDate(dateValue);
    return date && isValid(date) ? format(date, 'MM/dd/yyyy') : '-';
  };

  const { filteredItems, centers, years, persons, articles } = useMemo(() => {
    const all = items || [];
    const c = new Set<string>();
    const y = new Set<string>();
    const p = new Set<string>();
    const a = new Set<string>();

    all.forEach(i => {
      if (i.responsibility_center) c.add(i.responsibility_center);
      if (i.accountable_person) p.add(i.accountable_person);
      if (i.article) a.add(i.article);
      const acq = safeParseDate(i.acquisition_date);
      if (acq) y.add(getYear(acq).toString());
    });

    const filtered = all.filter(i => {
      const matchSearch = !searchQuery || [i.id, i.article, i.accountable_person, i.responsibility_center, i.serial_number, i.property_number].some(f => (f || '').toLowerCase().includes(searchQuery.toLowerCase()));
      const matchCenter = filterCenter === 'all' || i.responsibility_center === filterCenter;
      const matchYear = filterYear === 'all' || (i.acquisition_date && getYear(safeParseDate(i.acquisition_date)!).toString() === filterYear);
      const matchPerson = filterPerson === 'all' || i.accountable_person === filterPerson;
      const matchArticle = filterArticle === 'all' || i.article === filterArticle;
      return matchSearch && matchCenter && matchYear && matchPerson && matchArticle;
    });

    if (sortBy === 'newest') filtered.sort((a, b) => (b.id || '').localeCompare(a.id || ''));
    else if (sortBy === 'oldest') filtered.sort((a, b) => (a.id || '').localeCompare(b.id || ''));
    else filtered.sort((a, b) => (a.number || '').localeCompare(b.number || '', undefined, { numeric: true }));

    return { filteredItems: filtered, centers: Array.from(c).sort(), years: Array.from(y).sort((a,b)=>b.localeCompare(a)), persons: Array.from(p).sort(), articles: Array.from(a).sort() };
  }, [items, searchQuery, filterCenter, filterYear, filterPerson, filterArticle, sortBy]);

  const paginatedItems = useMemo(() => filteredItems.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage), [filteredItems, currentPage, itemsPerPage]);
  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);

  const handlePrint = () => {
    const selection = selectedIds.size > 0 ? items?.filter(i => selectedIds.has(i.id)) || [] : filteredItems;
    setItemToPrint(selection);
    setIsPrintDialogOpen(true);
  };

  const toggleColumn = (columnId: string) => {
    const next = new Set(visibleColumns);
    if (next.has(columnId)) next.delete(columnId);
    else next.add(columnId);
    setVisibleColumns(next);
  };

  const requestApproval = async (item: InventoryItem, action: 'delete' | 'deactivate' | 'restore') => {
    if (!firestore || !currentUser) return;
    try {
        await addDoc(collection(firestore, 'approvals'), {
            itemId: item.id, itemArticle: item.article, action, requestedByUserId: currentUser.id, requestedByUserName: currentUser.name, status: 'pending', timestamp: serverTimestamp(),
        });
        toast({ title: 'Request Submitted' });
    } catch (e: any) {
        toast({ variant: 'destructive', title: 'Action Failed' });
    }
  };

  return (
    <main className="flex flex-1 flex-col gap-4 px-4 md:px-8 mt-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold font-headline">{title}</h1>
        <div className="flex items-center gap-2">
           <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                  <LayoutList className="h-4 w-4" /> Columns
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 h-[400px] overflow-y-auto">
                <DropdownMenuLabel>Select Visible Columns</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {ALL_COLUMNS.map((col) => (
                  <DropdownMenuCheckboxItem
                    key={col.id}
                    checked={visibleColumns.has(col.id)}
                    onCheckedChange={() => toggleColumn(col.id)}
                    onSelect={(e) => e.preventDefault()}
                  >
                    {col.label}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
           </DropdownMenu>
           <Button onClick={() => setIsScannerOpen(true)} variant="outline" size="sm" className="gap-2"><ScanLine className="h-4 w-4" /> Scan</Button>
           <Button onClick={handlePrint} variant="default" size="sm" className="gap-2"><Printer className="h-4 w-4" /> Print</Button>
        </div>
      </div>

      <Card>
        <CardHeader className="p-4 space-y-4">
          <div className="flex flex-wrap gap-2">
              <div className="relative flex-1 min-w-[250px]">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search ID, Article, Office..." className="pl-8 h-9" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
              </div>
              <Select value={filterCenter} onValueChange={setFilterCenter}>
                  <SelectTrigger className="w-[150px] h-9"><SelectValue placeholder="Center" /></SelectTrigger>
                  <SelectContent><SelectItem value="all">All Centers</SelectItem>{centers.map(c=>(<SelectItem key={c} value={c}>{c}</SelectItem>))}</SelectContent>
              </Select>
              <Select value={filterYear} onValueChange={setFilterYear}>
                  <SelectTrigger className="w-[120px] h-9"><SelectValue placeholder="Year" /></SelectTrigger>
                  <SelectContent><SelectItem value="all">All Years</SelectItem>{years.map(y=>(<SelectItem key={y} value={y}>{y}</SelectItem>))}</SelectContent>
              </Select>
              <Select value={filterPerson} onValueChange={setFilterPerson}>
                  <SelectTrigger className="w-[180px] h-9"><SelectValue placeholder="Person" /></SelectTrigger>
                  <SelectContent><SelectItem value="all">All Persons</SelectItem>{persons.map(p=>(<SelectItem key={p} value={p}>{p}</SelectItem>))}</SelectContent>
              </Select>
              <Select value={filterArticle} onValueChange={setFilterArticle}>
                  <SelectTrigger className="w-[180px] h-9"><SelectValue placeholder="Article" /></SelectTrigger>
                  <SelectContent><SelectItem value="all">All Articles</SelectItem>{articles.map(a=>(<SelectItem key={a} value={a}>{a}</SelectItem>))}</SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-[120px] h-9"><SelectValue placeholder="Sort" /></SelectTrigger>
                  <SelectContent>
                      <SelectItem value="default">Default</SelectItem>
                      <SelectItem value="newest">Newest</SelectItem>
                      <SelectItem value="oldest">Oldest</SelectItem>
                  </SelectContent>
              </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="text-[10px] uppercase font-bold bg-muted/30">
                <TableHead className="w-[40px] text-center sticky left-0 z-20 bg-background"><Checkbox checked={paginatedItems.length > 0 && paginatedItems.every(i => selectedIds.has(i.id))} onCheckedChange={(c) => { const n = new Set(selectedIds); paginatedItems.forEach(i => c ? n.add(i.id) : n.delete(i.id)); setSelectedIds(n); }} /></TableHead>
                <TableHead className="w-[40px] text-center sticky left-[40px] z-20 bg-background border-r">Actions</TableHead>
                {visibleColumns.has('qr_code') && <TableHead className="w-[100px] text-center">QR Code</TableHead>}
                {visibleColumns.has('id') && <TableHead className="min-w-[120px]">Item ID</TableHead>}
                {visibleColumns.has('deadline') && <TableHead>Deadline</TableHead>}
                {visibleColumns.has('deadline_instructions') && <TableHead>Instructions</TableHead>}
                {visibleColumns.has('date_received') && <TableHead>Date Rec.</TableHead>}
                {visibleColumns.has('article') && <TableHead className="min-w-[200px]">Article</TableHead>}
                {visibleColumns.has('brand_model') && <TableHead>Brand/Model</TableHead>}
                {visibleColumns.has('serial_number') && <TableHead>Serial #</TableHead>}
                {visibleColumns.has('particulars') && <TableHead>Particulars</TableHead>}
                {visibleColumns.has('number') && <TableHead>Number</TableHead>}
                {visibleColumns.has('engas_property_number_v1') && <TableHead>eNGAS V1</TableHead>}
                {visibleColumns.has('engas_property_number_v2') && <TableHead>eNGAS V2</TableHead>}
                {visibleColumns.has('acquisition_date') && <TableHead>Acq. Date</TableHead>}
                {visibleColumns.has('acquisition_cost') && <TableHead className="text-right">Acq. Cost</TableHead>}
                {visibleColumns.has('property_number') && <TableHead>Prop #</TableHead>}
                {visibleColumns.has('est_useful_life') && <TableHead>Life</TableHead>}
                {visibleColumns.has('unit_of_measure') && <TableHead>UOM</TableHead>}
                {visibleColumns.has('unit_value') && <TableHead>Unit Val</TableHead>}
                {visibleColumns.has('balance_per_card') && <TableHead>Bal Card</TableHead>}
                {visibleColumns.has('on_hand_per_count') && <TableHead>On Hand</TableHead>}
                {visibleColumns.has('short_over_qty') && <TableHead>Short Qty</TableHead>}
                {visibleColumns.has('short_over_val') && <TableHead>Short Val</TableHead>}
                {visibleColumns.has('responsibility_center') && <TableHead>Center</TableHead>}
                {visibleColumns.has('accountable_person') && <TableHead>Person</TableHead>}
                {visibleColumns.has('prev_condition') && <TableHead>Prev. Cond</TableHead>}
                {visibleColumns.has('location') && <TableHead>Location</TableHead>}
                {visibleColumns.has('current_condition') && <TableHead>Curr. Cond</TableHead>}
                {visibleColumns.has('remarks') && <TableHead>Remarks</TableHead>}
                {visibleColumns.has('supplier') && <TableHead>Supplier</TableHead>}
                {visibleColumns.has('po_number') && <TableHead>PO #</TableHead>}
                {visibleColumns.has('air_ris_number') && <TableHead>RIS #</TableHead>}
                {visibleColumns.has('notes') && <TableHead>Notes</TableHead>}
                {visibleColumns.has('jev_number') && <TableHead>JEV #</TableHead>}
                {visibleColumns.has('item_quantity') && <TableHead>Qty</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
                {isLoading ? (
                Array.from({ length: 10 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell className="sticky left-0 bg-background"><Checkbox disabled /></TableCell>
                      <TableCell className="sticky left-[40px] bg-background border-r"><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
                      {Array.from({ length: visibleColumns.size }).map((__, ci) => (<TableCell key={ci}><Skeleton className="h-4 w-full" /></TableCell>))}
                    </TableRow>
                ))
                ) : paginatedItems.length > 0 ? (
                paginatedItems.map((i) => (
                    <TableRow key={i.id} className="text-xs hover:bg-muted/50 whitespace-nowrap">
                        <TableCell className="sticky left-0 z-10 bg-background text-center"><Checkbox checked={selectedIds.has(i.id)} onCheckedChange={(c) => { const n = new Set(selectedIds); c ? n.add(i.id) : n.delete(i.id); setSelectedIds(n); }} /></TableCell>
                        <TableCell className="sticky left-[40px] z-10 bg-background border-r text-center">
                        {canPerformActions ? (
                            <DropdownMenu>
                            <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" className="h-6 w-6"><MoreHorizontal className="h-3 w-3" /></Button></DropdownMenuTrigger>
                            <DropdownMenuContent align="start">
                                <DropdownMenuItem onSelect={() => { sessionStorage.setItem('editItemData', JSON.stringify(i)); router.push(`/dashboard/edit/${encodeURIComponent(i.id)}`); }}>Edit</DropdownMenuItem>
                                {isAdminOrDev && !isInactiveSheet && <DropdownMenuItem onSelect={async () => { 
                                  const baseUrl = window.location.origin;
                                  const params = new URLSearchParams({
                                      article: i.article || 'N/A',
                                      brand: i.brand_model || 'N/A',
                                      serial: i.serial_number || 'N/A',
                                      prop: i.property_number || 'N/A',
                                      person: i.accountable_person || 'N/A',
                                      office: i.responsibility_center || 'GSO',
                                      par: i.number || 'N/A',
                                      date: i.acquisition_date ? format(safeParseDate(i.acquisition_date)!, 'MM/dd/yyyy') : 'N/A',
                                      amount: String(i.acquisition_cost || '0.00'),
                                  });
                                  const q = await QRCode.toDataURL(`${baseUrl}/public/property-tag?${params.toString()}`);
                                  await setDoc(doc(firestore!, 'inventory', i.id), { qr_code: q }, { merge: true }); toast({ title: 'QR Generated' }); 
                                }}>Generate QR</DropdownMenuItem>}
                                <DropdownMenuItem onSelect={() => requestApproval(i, isInactiveSheet ? 'restore' : 'deactivate')}>{isInactiveSheet ? 'Restore' : 'Deactivate'}</DropdownMenuItem>
                                <DropdownMenuSeparator /><DropdownMenuItem onSelect={() => requestApproval(i, 'delete')} className="text-destructive">Delete</DropdownMenuItem>
                            </DropdownMenuContent>
                            </DropdownMenu>
                        ) : '-'}
                        </TableCell>
                        {visibleColumns.has('qr_code') && (
                          <TableCell className="text-center">
                            {i.qr_code ? (
                              <button 
                                onClick={() => { setQrToPreview({ url: i.qr_code!, article: i.article }); setIsQRPreviewOpen(true); }}
                                className="transition-transform hover:scale-110 active:scale-95 p-1 border rounded bg-white shadow-sm"
                              >
                                <img src={i.qr_code} alt="QR" className="w-16 h-16 mx-auto object-contain" />
                              </button>
                            ) : (
                              <QrCode className="w-8 h-8 mx-auto opacity-10" />
                            )}
                          </TableCell>
                        )}
                        {visibleColumns.has('id') && <TableCell className="font-mono text-[10px]">{i.id}</TableCell>}
                        {visibleColumns.has('deadline') && <TableCell>{formatDate(i.deadline)}</TableCell>}
                        {visibleColumns.has('deadline_instructions') && <TableCell className="max-w-[150px] truncate">{i.deadline_instructions || '-'}</TableCell>}
                        {visibleColumns.has('date_received') && <TableCell>{formatDate(i.date_received)}</TableCell>}
                        {visibleColumns.has('article') && <TableCell className="font-semibold">{i.article}</TableCell>}
                        {visibleColumns.has('brand_model') && <TableCell>{i.brand_model || '-'}</TableCell>}
                        {visibleColumns.has('serial_number') && <TableCell className="font-mono">{i.serial_number || '-'}</TableCell>}
                        {visibleColumns.has('particulars') && <TableCell className="max-w-[200px] truncate" title={i.particulars}>{i.particulars || '-'}</TableCell>}
                        {visibleColumns.has('number') && <TableCell>{i.number || '-'}</TableCell>}
                        {visibleColumns.has('engas_property_number_v1') && <TableCell>{i.engas_property_number_v1 || '-'}</TableCell>}
                        {visibleColumns.has('engas_property_number_v2') && <TableCell>{i.engas_property_number_v2 || '-'}</TableCell>}
                        {visibleColumns.has('acquisition_date') && <TableCell>{formatDate(i.acquisition_date)}</TableCell>}
                        {visibleColumns.has('acquisition_cost') && <TableCell className="text-right font-mono">₱{formatNumber(i.acquisition_cost)}</TableCell>}
                        {visibleColumns.has('property_number') && <TableCell>{i.property_number || '-'}</TableCell>}
                        {visibleColumns.has('est_useful_life') && <TableCell>{i.est_useful_life || '-'}</TableCell>}
                        {visibleColumns.has('unit_of_measure') && <TableCell>{i.unit_of_measure || '-'}</TableCell>}
                        {visibleColumns.has('unit_value') && <TableCell>{formatNumber(i.unit_value)}</TableCell>}
                        {visibleColumns.has('balance_per_card') && <TableCell>{formatNumber(i.balance_per_card)}</TableCell>}
                        {visibleColumns.has('on_hand_per_count') && <TableCell>{formatNumber(i.on_hand_per_count)}</TableCell>}
                        {visibleColumns.has('short_over_qty') && <TableCell>{formatNumber(i.short_over_qty)}</TableCell>}
                        {visibleColumns.has('short_over_val') && <TableCell>{formatNumber(i.short_over_val)}</TableCell>}
                        {visibleColumns.has('responsibility_center') && <TableCell className="max-w-[150px] truncate">{i.responsibility_center}</TableCell>}
                        {visibleColumns.has('accountable_person') && <TableCell>{i.accountable_person}</TableCell>}
                        {visibleColumns.has('prev_condition') && <TableCell>{i.prev_condition || '-'}</TableCell>}
                        {visibleColumns.has('location') && <TableCell>{i.location || '-'}</TableCell>}
                        {visibleColumns.has('current_condition') && <TableCell>{i.current_condition || '-'}</TableCell>}
                        {visibleColumns.has('remarks') && <TableCell>{i.remarks || '-'}</TableCell>}
                        {visibleColumns.has('supplier') && <TableCell>{i.supplier || '-'}</TableCell>}
                        {visibleColumns.has('po_number') && <TableCell>{i.po_number || '-'}</TableCell>}
                        {visibleColumns.has('air_ris_number') && <TableCell>{i.air_ris_number || '-'}</TableCell>}
                        {visibleColumns.has('notes') && <TableCell>{i.notes || '-'}</TableCell>}
                        {visibleColumns.has('jev_number') && <TableCell>{i.jev_number || '-'}</TableCell>}
                        {visibleColumns.has('item_quantity') && <TableCell>{i.item_quantity || 1}</TableCell>}
                    </TableRow>
                    ))
                ) : (
                <TableRow><TableCell colSpan={ALL_COLUMNS.length + 2} className="text-center h-24 text-muted-foreground italic">No items found.</TableCell></TableRow>
                )}
            </TableBody>
          </Table>
        </CardContent>
         <CardFooter className="flex flex-col sm:flex-row items-center justify-end p-4 border-t gap-4">
          {totalPages > 1 && (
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
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  if (val >= 1 && val <= totalPages) {
                      setCurrentPage(val);
                  }
                }} 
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
          )}
        </CardFooter>
      </Card>
      
      <Dialog open={isQRPreviewOpen} onOpenChange={setIsQRPreviewOpen}>
        <DialogContent className="sm:max-w-md flex flex-col items-center">
          <DialogHeader className="w-full">
            <DialogTitle className="text-center">QR Code Preview</DialogTitle>
            <DialogDescription className="text-center">
              Large view for: <strong>{qrToPreview?.article}</strong>
            </DialogDescription>
          </DialogHeader>
          <div className="p-8 bg-white border-2 border-primary/20 rounded-xl shadow-inner mt-4">
             {qrToPreview && (
                <img 
                  src={qrToPreview.url} 
                  alt="QR Preview" 
                  className="w-64 h-64 object-contain"
                />
             )}
          </div>
          <CardFooter className="w-full justify-center pt-6">
            <Button variant="outline" onClick={() => setIsQRPreviewOpen(false)}>Close Preview</Button>
          </CardFooter>
        </DialogContent>
      </Dialog>

      <PrintDialog open={isPrintDialogOpen} onOpenChange={setIsPrintDialogOpen} itemsToPrint={itemToPrint ?? filteredItems} title={title} />
      <QRScanner open={isScannerOpen} onOpenChange={setIsScannerOpen} onScanSuccess={(d) => { 
        if (d.includes('public/property-tag')) {
          window.open(d, '_blank');
        } else {
          const m = d.match(/item\/([^/]+)$/); 
          if (m) router.push(`/dashboard/edit/${m[1]}`); 
        }
      }} />
    </main>
  );
}

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule, HttpEventType } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { AgGridAngular } from 'ag-grid-angular';
import { ColDef, GridOptions, GridApi } from 'ag-grid-community';

// --- Configuración Localización (Mismo de antes) ---
const AG_GRID_LOCALE_ES = {
  page: 'Página', more: 'Más', to: 'a', of: 'de', next: 'Siguiente', last: 'Último',
  first: 'Primero', previous: 'Anterior', loadingOoo: 'Cargando...',
  selectAll: '(Seleccionar Todo)', searchOoo: 'Buscar...', blanks: '(Vacío)',
  filterOoo: 'Filtrar...', noRowsToShow: 'No hay movimientos registrados',
  thousandSeparator: '.', decimalSeparator: ','
};

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, HttpClientModule, AgGridAngular, FormsModule],
  templateUrl: './app.component.html',
  styles: []
})
export class AppComponent implements OnInit {
  isDragging = false;
  selectedFile: File | null = null;
  uploadProgress = 0;
  isUploading = false;
  searchText: string = ''; 
  
  // API URL (Relativa, gracias al proxy de Nginx)
  private apiUrl = '/api/v1';

  // --- Configuración Grid ---
  themeClass = "ag-theme-quartz-dark"; 
  private gridApi!: GridApi;

  colDefs: ColDef[] = [
    { headerName: 'Fecha', field: 'fecha', minWidth: 110, flex: 1, sort: 'desc' }, // Ordenado por defecto
    { headerName: 'Ref.', field: 'referencia_ubii', minWidth: 100, flex: 1 },
    { headerName: 'Concepto / Descripción', field: 'concepto', minWidth: 200, flex: 2 },
    { 
      headerName: 'Monto', 
      field: 'monto', 
      minWidth: 120,
      type: 'rightAligned',
      valueFormatter: params => {
        if (!params.value) return '0,00';
        return new Intl.NumberFormat('es-VE', { style: 'currency', currency: 'VES' }).format(params.value);
      },
      cellStyle: params => {
        if (params.value < 0) return { color: '#ef4444' };
        return { color: '#10b981' };
      }
    },
    { 
      headerName: 'Estado', 
      field: 'status', 
      minWidth: 100,
      cellRenderer: (params: any) => {
        const status = params.value || 'pending';
        let colorClass = 'text-gray-400';
        if (status === 'processed' || status === 'procesado') colorClass = 'text-emerald-400';
        if (status === 'pending') colorClass = 'text-yellow-400';
        if (status === 'failed' || status === 'error') colorClass = 'text-red-400';
        return `<span class="font-bold uppercase text-xs ${colorClass}">${status}</span>`;
      }
    }
  ];

  defaultColDef: ColDef = { sortable: true, resizable: true, filter: true, suppressMenu: true };
  
  gridOptions: GridOptions = {
    localeText: AG_GRID_LOCALE_ES,
    pagination: true,
    paginationPageSize: 10,
    rowHeight: 50,
    onGridReady: (params) => { this.gridApi = params.api; }
  };

  rowData: any[] = []; // Ahora empieza vacío

  constructor(private http: HttpClient) {}

  // 1. Cargar datos al iniciar
  ngOnInit() {
    this.loadData();
  }

  loadData() {
    // Si el grid muestra "Cargando...", es buen UX
    if (this.gridApi) this.gridApi.showLoadingOverlay();

    this.http.get<any[]>(`${this.apiUrl}/movimientos`).subscribe({
      next: (data) => {
        this.rowData = data;
        if (this.gridApi) this.gridApi.hideOverlay();
      },
      error: (err) => {
        console.error('Error cargando datos', err);
        if (this.gridApi) this.gridApi.showNoRowsOverlay();
      }
    });
  }

  // --- Drag & Drop (Igual que antes) ---
  onDragOver(event: DragEvent) { event.preventDefault(); event.stopPropagation(); this.isDragging = true; }
  onDragLeave(event: DragEvent) { event.preventDefault(); event.stopPropagation(); this.isDragging = false; }
  onDrop(event: DragEvent) {
    event.preventDefault(); event.stopPropagation(); this.isDragging = false;
    if (event.dataTransfer?.files.length) this.handleFile(event.dataTransfer.files[0]);
  }
  onFileSelected(event: any) { if (event.target.files.length) this.handleFile(event.target.files[0]); }
  
  handleFile(file: File) {
    if (file.type === 'text/csv' || file.name.endsWith('.csv') || file.name.endsWith('.txt')) {
      this.selectedFile = file;
    } else {
      alert('Solo archivos CSV permitidos.');
    }
  }

  // 2. Subida Real al Backend
  upload() {
    if (!this.selectedFile) return;
    
    this.isUploading = true;
    this.uploadProgress = 0;

    const formData = new FormData();
    formData.append('csv_file', this.selectedFile);

    this.http.post(`${this.apiUrl}/importar`, formData, {
      reportProgress: true,
      observe: 'events'
    }).subscribe({
      next: (event) => {
        // Calculamos el progreso de subida
        if (event.type === HttpEventType.UploadProgress && event.total) {
          this.uploadProgress = Math.round(100 * event.loaded / event.total);
        }
        // Cuando el servidor responde (Rust terminó)
        else if (event.type === HttpEventType.Response) {
          this.isUploading = false;
          this.selectedFile = null;
          
          // Mostramos alerta de éxito (o usamos una notificación toast si tuviéramos)
          const body: any = event.body;
          alert(`✅ Proceso Terminado.\n\n${body.message}`);
          
          // Recargamos la tabla automáticamente
          this.loadData();
        }
      },
      error: (err) => {
        this.isUploading = false;
        console.error(err);
        let msg = 'Error desconocido';
        if (err.error && err.error.error) msg = err.error.error;
        if (err.error && err.error.details) msg += `\n${err.error.details}`;
        alert(`❌ Error:\n${msg}`);
      }
    });
  }
}


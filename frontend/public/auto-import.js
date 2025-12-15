// Auto-Import Script für merged_jobrad.xlsx
// Dieses Skript kann verwendet werden, um die Excel-Datei automatisch beim Start zu laden

window.autoImportJobradData = async function() {
  try {
    const response = await fetch('/merged_jobrad.xlsx');
    if (!response.ok) {
      console.log('merged_jobrad.xlsx nicht gefunden - überspringe Auto-Import');
      return null;
    }
    
    const arrayBuffer = await response.arrayBuffer();
    const XLSX = await import('https://cdn.sheetjs.com/xlsx-0.20.0/package/xlsx.mjs');
    
    const workbook = XLSX.read(new Uint8Array(arrayBuffer), { type: 'array' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false });
    
    console.log(`Auto-Import: ${data.length - 1} Zeilen aus merged_jobrad.xlsx geladen`);
    return data;
  } catch (error) {
    console.error('Fehler beim Auto-Import:', error);
    return null;
  }
};

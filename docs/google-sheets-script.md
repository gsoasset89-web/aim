# Google Sheets Integration Script

To link your Google Sheet to the A.I.M system so that data entered in the **Consumption Entry** page is automatically saved to your sheet, and to enable **Row Transfers** in the Inventory Prototype, follow these steps:

## 1. Open your Google Sheet
Go to your master workbook.

## 2. Open Apps Script
In the menu bar, go to **Extensions** > **Apps Script**.

## 3. Paste the following Code
Delete any code in the editor and paste this master script:

```javascript
/**
 * A.I.M - Asset Inventory Management
 * Master Integration & Transfer Script v2.0
 */

function doPost(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  
  try {
    var data = JSON.parse(e.postData.contents);
    
    // 1. Handle Row Transfers (Cut and Paste)
    if (data.action === 'TRANSFER') {
      var sourceSheet = ss.getSheetByName(data.sourceSheetName);
      var destSheet = ss.getSheetByName(data.destSheetName);
      
      if (!sourceSheet || !destSheet) {
        throw new Error("Source or Destination sheet not found: " + data.sourceSheetName + " -> " + data.destSheetName);
      }
      
      var rows = sourceSheet.getDataRange().getValues();
      var targetRowIndex = -1;
      
      // Find row by identifier (Property Number or Serial Number)
      for (var i = 0; i < rows.length; i++) {
        if (rows[i].indexOf(data.identifier) !== -1) {
          targetRowIndex = i + 1;
          break;
        }
      }
      
      if (targetRowIndex === -1) {
        throw new Error("Row not found with identifier: " + data.identifier);
      }
      
      // Move the row
      destSheet.appendRow(data.rowData);
      sourceSheet.deleteRow(targetRowIndex);
      
      return ContentService.createTextOutput(JSON.stringify({ "result": "success", "message": "Row transferred successfully" }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    // 2. Handle Fuel reporting
    if (data.type === 'fuel') {
      var sheet = ss.getSheetByName("FUEL LOGS") || ss.getSheets()[0];
      sheet.appendRow([
        null, null, null, null,
        data.month,
        data.day,
        data.year,
        data.tripTicket || '-',
        data.office,
        data.plateNumber || '-',
        data.amount,
        data.unitCost || 0,
        data.cost,
        data.orNumber || '-',
        data.odometer || 0,
        data.fuelType || '-'
      ]);
    } else {
      // 3. Handle Water / Electricity entry
      var sheet = ss.getSheetByName(data.type.toUpperCase() + " LOGS") || ss.getSheets()[0];
      sheet.appendRow([
        new Date(data.date),
        data.office,
        data.amount,
        data.cost,
        data.userName
      ]);
    }
    
    return ContentService.createTextOutput(JSON.stringify({ "result": "success" }))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ "result": "error", "error": err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  return ContentService.createTextOutput("A.I.M API Active.");
}
```

## 4. Deploy the Script
1. Click **Deploy** > **New deployment**.
2. Select type: **Web app**.
3. Description: `AIM Master Controller`.
4. Execute as: **Me**.
5. Who has access: **Anyone**.
6. Click **Deploy**.
7. Copy the **Web App URL**.

## 5. Link to A.I.M
1. Paste the **Web App URL** into the **Consumption Entry** settings OR use it as the source for your activity feed in the Prototype.

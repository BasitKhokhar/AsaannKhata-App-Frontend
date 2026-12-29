# AsaanKhata Printer Setup Guide

## Connect a receipt printer and print a test receipt

This guide explains how to connect common receipt printers to AsaanKhata on Android. Follow the section that matches your printer: Bluetooth Classic, Bluetooth Low Energy (BLE), or USB/OTG. If you cannot identify the connection type, check the printer manual or ask the seller.

> **Important:** A printer appearing as paired, connected, or selected does not guarantee that it can print from the app. The printer must support ESC/POS receipt printing over the connection you choose. Always print a test receipt before using it for sales.

## Before you begin

1. Turn on the printer and load thermal paper. Check the paper direction and close the cover fully.
2. Keep the printer charged or connected to its power supply.
3. Check the printer manual or label for its connection type and supported command language. This app's direct thermal printing supports ESC/POS over USB/OTG, Bluetooth Classic SPP, and selected BLE write channels.
4. Update/install an Android app build that includes printer support. Direct thermal printing is not available in Expo Go. On iPhone/iPad, use system printing or share a PDF.

## Open printer settings

1. Open AsaanKhata and choose the correct shop.
2. Open **Settings → Receipt printers**.
3. Use **Refresh printers** after pairing or plugging in a printer.
4. Select the printer under the matching connection section. The selected row is marked **Selected**.
5. Choose the paper width and print-head width using the printer manual as your guide. For an 80 mm printer, start with 80 mm paper and the documented head width (often 576 or 512 dots). For 50, 55, or 58 mm paper, available widths are 320, 360, or 384 dots. These are printer-specific; if output is cut off or too narrow, try the other documented width.
6. Leave **Use automatic cutter** off unless the printer has a cutter.
7. Tap **Connect & test print**. Wait for the job to finish and check the paper. “Test data sent” means the app sent data; it does not prove that readable paper came out.

## Bluetooth Classic printer (SPP)

Use this path when the printer manual says Bluetooth Classic, SPP, or RFCOMM and ESC/POS.

1. On the phone, open Android **Settings → Bluetooth**.
2. Turn Bluetooth on. Put the printer in pairing mode as described by its manual.
3. Tap the printer in available devices and complete pairing. Enter the PIN shown in the manual if Android asks; common PINs vary, so do not guess repeatedly.
4. Return to AsaanKhata **Settings → Receipt printers** and tap **Refresh printers**.
5. Under **Bluetooth Classic printers**, tap **Allow Bluetooth access** if asked.
6. Tap **Open Bluetooth settings** if you still need to pair. Then return to the app and refresh.
7. Tap the printer's name/address in the paired device list. Make sure the selected printer is the receipt printer, not a headset or another device.
8. Set paper/head width and run **Connect & test print**.

Android may show a device as connected even when the app has not opened its SPP printing connection. The test print is the check for the app's connection.

## Bluetooth Low Energy (BLE) printer

Use this path only when the printer manual or seller confirms BLE printing and gives the writable service/characteristic or channel information.

1. Turn on the printer. Pair it in Android settings only if its manual requires pairing.
2. In AsaanKhata printer settings, tap **Scan nearby BLE devices** and allow the requested Bluetooth/nearby-device permission.
3. Tap the printer found by the scan.
4. The app shows writable channels. Choose the channel documented for ESC/POS printing by the printer maker. A channel being writable does not prove it is the correct print channel.
5. Select the printer, set width, and run **Connect & test print**.

If no printer appears, keep the printer close to the phone, check that BLE is enabled, and retry. Android 11 and earlier may also require location permission and Location to be on. If no writable channel is listed, ask the seller for the correct BLE print channel or use the manufacturer's print service.

## USB / OTG printer

Use this path when the printer has a USB data port and the phone supports USB OTG.

1. Power on the printer and connect it to the phone with a data-capable USB cable and compatible OTG adapter. Charging-only cables will not work.
2. When Android asks to allow AsaanKhata to access the USB device, approve it.
3. In **Settings → Receipt printers**, tap **Refresh printers**.
4. Under **USB / OTG printers**, select the printer. Approve USB access if asked.
5. Set paper/head width and run the test print.

If the app says no compatible USB interface was found, check printer power, OTG support, cable/adapter, and whether the cable carries data. Some printers need a manufacturer driver or are not compatible with direct ESC/POS output.

## System printer or PDF

Choose **System printer / AirPrint** to open the phone's print dialog or use an installed print service. You can also use the app's receipt PDF sharing option. This is useful for printers that require a manufacturer service or for saving/sharing a receipt. System print services vary by phone and printer.

## Troubleshooting

### “Could not print. Check the selected printer, power, paper and connection.”

1. Confirm that the correct printer is selected and powered on.
2. Check paper, cover, battery/power, and Bluetooth/USB connection.
3. Turn the printer off and on, return to AsaanKhata, tap **Refresh printers**, and try one test print.
4. Verify the connection type: Classic SPP printers belong in the Classic list; BLE printers must be scanned and configured under BLE.
5. Check that the printer supports ESC/POS raster printing on that connection. A printer can pair successfully but use a different protocol or require its own app/driver.
6. Confirm the paper and head width in the printer manual.

The app does not automatically retry failed jobs because a failed connection can happen after part of a receipt has already printed. Check the paper before trying again to avoid a duplicate.

### Printer is paired in Android but missing in the app

- Tap **Allow Bluetooth access**, accept Android's permission prompt, then tap **Refresh printers**.
- Confirm that it is a Classic printer; BLE-only devices do not appear in the Classic list.
- Unpair and pair again in Android settings if the device is stale, then refresh.

### BLE scan finds the printer but it will not print

- Select the print channel specified by the manufacturer. Do not pick a channel at random.
- Confirm ESC/POS support over BLE. Some BLE printers use proprietary framing, authentication, or a vendor app and are not supported by generic direct printing.

### USB printer is not listed

- Use a powered printer, a data cable, and an OTG adapter supported by the phone.
- Reconnect the cable and approve the Android USB access prompt.
- If it still does not appear, check the printer's USB mode and whether it supports standard ESC/POS USB printing.

### Test receipt is blank, garbled, too wide, or cut off

- Blank/garbled output can mean an unsupported command protocol or incompatible firmware. Confirm ESC/POS raster support with the seller.
- For clipped or narrow output, choose the correct paper size and try the other supported head width from the printer manual.
- Turn the cutter option off if the printer has no cutter. Feed/cutter behavior differs by model.

## What to send support

If the issue continues, send:

- Printer brand and exact model (a clear photo of its label/box is helpful).
- Phone model and Android version.
- Connection type: Bluetooth Classic, BLE, or USB/OTG.
- A screenshot of AsaanKhata printer settings showing the selected device and any error.
- Whether Android shows the printer paired/connected and whether the printer's own test page works.
- Paper width and selected print-head width.

Do not send account passwords or one-time verification codes.

## Compatibility note

Direct printing supports Android USB/OTG ESC/POS, Bluetooth Classic SPP/RFCOMM ESC/POS, and BLE ESC/POS over a selected writable channel. Other protocols such as CPCL, TSPL, ZPL, proprietary BLE formats, Wi-Fi/network printing, and manufacturer-only services may need the printer maker's app or driver. Hardware compatibility cannot be confirmed from the Bluetooth name alone.

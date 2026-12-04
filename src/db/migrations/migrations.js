// Explicit imports are required for Expo/React Native SQLite migrations.
import journal from './meta/_journal.json';
import m0000 from './0000_salty_shriek.sql';
import m0001 from './0001_loud_george_stacy.sql';
import m0002 from './0002_bill_payment_method.sql';
import m0003 from './0003_expenses.sql';
import m0004 from './0004_greedy_gauntlet.sql';
import m0005 from './0005_thankful_piledriver.sql';
import m0006 from './0006_product_image_sync.sql';
import m0007 from './0007_barcode_receipts.sql';
import m0008 from './0008_liquid_stock.sql';
import m0009 from './0009_dynamic_shop_entitlements.sql';
import m0010 from './0010_staff_book.sql';
import m0011 from './0011_staff_payroll.sql';
import m0012 from './0012_shop_edit_sync.sql';
import m0013 from './0013_weight_stock.sql';
import m0014 from './0014_stock_mode_tutorial_images.sql';
import m0015 from './0015_stock_mode_tutorial_image_order.sql';
import m0016 from './0016_stock_mode_tutorial_remote_version.sql';

export default {
  journal,
  migrations: { m0000, m0001, m0002, m0003, m0004, m0005, m0006, m0007, m0008, m0009, m0010, m0011, m0012, m0013, m0014, m0015, m0016 },
};

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Product = require('../model/Product');

const defaultCsvPath = path.join(__dirname, '..', 'data', 'dataset.csv');
const csvPath = process.argv[2] ? path.resolve(process.argv[2]) : defaultCsvPath;
const batchSize = 500;

function parseCsv(text) {
    const rows = [];
    let row = [];
    let field = '';
    let quoted = false;

    for (let index = 0; index < text.length; index += 1) {
        const character = text[index];

        if (quoted) {
            if (character === '"' && text[index + 1] === '"') {
                field += '"';
                index += 1;
            } else if (character === '"') {
                quoted = false;
            } else {
                field += character;
            }
            continue;
        }

        if (character === '"') {
            quoted = true;
        } else if (character === ',') {
            row.push(field);
            field = '';
        } else if (character === '\n') {
            row.push(field.replace(/\r$/, ''));
            rows.push(row);
            row = [];
            field = '';
        } else {
            field += character;
        }
    }

    if (field.length || row.length) {
        row.push(field.replace(/\r$/, ''));
        rows.push(row);
    }
    return rows;
}

function clean(value) {
    return String(value || '').replace(/\u00a0/g, ' ').trim();
}

function parseNumber(value) {
    const numeric = clean(value).replace(/[^0-9.]/g, '');
    if (!numeric) return null;
    const result = Number(numeric);
    return Number.isFinite(result) ? result : null;
}

function toProduct(row, rowNumber) {
    const name = clean(row.title);
    const price = parseNumber(row.selling_price);
    const imageUrls = clean(row.image_links).split(/\s*(?:\|\||;|,)\s*/)[0];
    if (!name || price === null || !imageUrls) return null;

    const description = [clean(row.description), clean(row.highlights)]
        .filter(Boolean)
        .join('\n');
    const datasetCategory = clean(row.category_1);
    const subcategory = clean(row.category_2);
    const leafCategory = clean(row.category_3);

    return {
        name,
        description: description || `${name} from ${subcategory || datasetCategory || 'the ShopNest catalog'}.`,
        price,
        mrp: parseNumber(row.mrp) || price,
        category: datasetCategory || subcategory || 'Other',
        subcategory,
        leafCategory,
        stock: 20,
        imageUrls,
        createdAt: new Date(),
        ratings: parseNumber(row.product_rating) || 0,
        sellerName: clean(row.seller_name),
        sellerRating: parseNumber(row.seller_rating) || 0,
        sourceKey: `flipkart-csv-${rowNumber}`,
        status: 'active'
    };
}

async function importProducts() {
    if (!process.env.MONGO_URI) throw new Error('MONGO_URI is missing from backend/.env');
    if (!fs.existsSync(csvPath)) throw new Error(`CSV file not found: ${csvPath}`);

    const rows = parseCsv(fs.readFileSync(csvPath, 'utf8'));
    if (rows.length < 2) throw new Error('CSV has no product rows');

    const headers = rows[0].map((header) => clean(header).replace(/^\uFEFF/, ''));
    const operations = [];
    let skipped = 0;
    let imported = 0;

    for (let index = 1; index < rows.length; index += 1) {
        const values = rows[index];
        if (values.length === 1 && !clean(values[0])) continue;
        const record = Object.fromEntries(headers.map((header, column) => [header, values[column] || '']));
        const product = toProduct(record, index);
        if (!product) {
            skipped += 1;
            continue;
        }
        operations.push({
            updateOne: {
                filter: { sourceKey: product.sourceKey },
                update: { $setOnInsert: product },
                upsert: true
            }
        });
        imported += 1;
    }

    await mongoose.connect(process.env.MONGO_URI);
    await Product.init();
    let inserted = 0;
    for (let index = 0; index < operations.length; index += batchSize) {
        const result = await Product.bulkWrite(operations.slice(index, index + batchSize), { ordered: false });
        inserted += result.upsertedCount || 0;
        console.log(`Processed ${Math.min(index + batchSize, operations.length)} / ${operations.length} catalog rows`);
    }

    console.log(`Catalog import complete: ${inserted} new products, ${imported - inserted} already imported, ${skipped} skipped.`);
}

importProducts()
    .catch((error) => {
        console.error('Catalog import failed:', error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose.connection.readyState) await mongoose.disconnect();
    });

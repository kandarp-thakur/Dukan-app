const mongoose = require('mongoose');
const Sale = require('../models/Sale');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const KhataEntry = require('../models/KhataEntry');
const Business = require('../models/Business');
const Invoice = require('../models/Invoice');
const { recomputeBalance } = require('./customerController');
const { computeGst, isIntraState, stateCodeFromGstin } = require('../utils/gst');

exports.listSales = async (req, res) => {
    const sales = await Sale.find({ businessId: req.businessId }).sort({ date: -1, createdAt: -1 });
    return res.json({ success: true, message: 'OK', data: { sales } });
};

exports.getSale = async (req, res) => {
    const sale = await Sale.findOne({ _id: req.params.id, businessId: req.businessId });
    if (!sale) {
        return res.status(404).json({ success: false, message: 'Sale not found' });
    }
    return res.json({ success: true, message: 'OK', data: { sale } });
};

exports.createSale = async (req, res) => {
    const { items, discount, tax, paymentMethod, customerId, date } = req.body;
    const isGst = req.body.isGst === true;

    if (paymentMethod === 'credit' && !customerId) {
        return res
            .status(400)
            .json({ success: false, message: 'Credit sales require a customer (khata)' });
    }

    const productItems = items.filter((item) => item.productId);
    const productIds = productItems.map((item) => item.productId);

    const [customer, products, business] = await Promise.all([
        customerId ? Customer.findOne({ _id: customerId, businessId: req.businessId }) : null,
        productIds.length > 0
            ? Product.find({ _id: { $in: productIds }, businessId: req.businessId })
            : [],
        Business.findById(req.businessId),
    ]);

    if (customerId && !customer) {
        return res.status(400).json({ success: false, message: 'Customer not found' });
    }

    // Validate stock for all catalog items before writing anything.
    const productById = new Map(products.map((p) => [p._id.toString(), p]));
    const stockRemaining = new Map(products.map((p) => [p._id.toString(), p.stockQty]));
    for (const item of productItems) {
        const key = item.productId.toString();
        const product = productById.get(key);
        if (!product) {
            return res.status(400).json({ success: false, message: `Product not found: ${item.name}` });
        }
        const available = stockRemaining.get(key);
        if (available < item.qty) {
            return res.status(400).json({
                success: false,
                message: `Insufficient stock for ${product.name}: ${available} available, ${item.qty} requested`,
            });
        }
        stockRemaining.set(key, available - item.qty);
    }

    if (!business) {
        return res.status(404).json({ success: false, message: 'Business not found' });
    }

    // GST rules are validated BEFORE consuming an invoice number, so a rejected
    // GST sale does not leave a gap in the invoice sequence.
    if (isGst && !business.gstin) {
        return res.status(400).json({ success: false, message: 'GST invoice requires business GSTIN' });
    }
    if (isGst && items.some((it) => Number(it.gstRate) > 0 && !it.hsn)) {
        return res.status(400).json({ success: false, message: 'HSN code is required for taxed items' });
    }

    // Atomic per-business invoice numbering (only after all validations pass).
    const numbered = await Business.findByIdAndUpdate(
        req.businessId,
        { $inc: { invoiceCounter: 1 } },
        { new: true }
    );
    const invoiceNumber = `${numbered.invoicePrefix}-${numbered.invoiceCounter}`;

    // Buyer snapshot: name defaults on every sale; GSTIN/address additionally for GST sales.
    let buyerName = req.body.buyerName || '';
    let buyerGstin = req.body.buyerGstin || '';
    let buyerAddress = req.body.buyerAddress || '';
    if (customer) {
        if (!buyerName) buyerName = customer.name || '';
        if (isGst) {
            if (!buyerGstin) buyerGstin = customer.gstin || '';
            if (!buyerAddress) buyerAddress = customer.address || '';
        }
    }

    let placeOfSupply = req.body.placeOfSupply || '';
    if (isGst && !placeOfSupply) {
        const derivedBuyerCode = buyerGstin ? stateCodeFromGstin(buyerGstin) : '';
        placeOfSupply = derivedBuyerCode || stateCodeFromGstin(business.gstin);
    }

    const gst = computeGst(
        items.map((it) => ({ amount: it.qty * it.rate, gstRate: Number(it.gstRate) || 0 })),
        discount || 0,
        isGst,
        isIntraState(business.gstin, placeOfSupply)
    );

    const sale = await Sale.create({
        businessId: req.businessId,
        items,
        discount: discount || 0,
        tax: isGst ? gst.tax : tax || 0,
        cgst: gst.cgst,
        sgst: gst.sgst,
        igst: gst.igst,
        isGst,
        buyerName,
        buyerGstin,
        buyerAddress,
        placeOfSupply,
        paymentMethod,
        customerId: customerId || null,
        invoiceNumber,
        date: date || undefined,
    });

    // Decrement stock for catalog items, record invoice, and record khata credit.
    const postSaleTasks = [
        Invoice.create({
            businessId: req.businessId,
            saleId: sale._id,
            invoiceNumber,
        }),
    ];
    if (productItems.length > 0) {
        postSaleTasks.push(
            Product.bulkWrite(
                productItems.map((item) => ({
                    updateOne: {
                        filter: { _id: item.productId, businessId: req.businessId },
                        update: { $inc: { stockQty: -item.qty } },
                    },
                }))
            )
        );
    }
    if (paymentMethod === 'credit' && customerId) {
        postSaleTasks.push(
            KhataEntry.create({
                businessId: req.businessId,
                customerId,
                type: 'credit',
                amount: sale.total,
                saleId: sale._id,
                note: `Sale ${invoiceNumber}`,
            }).then(() => recomputeBalance(req.businessId, customerId))
        );
    }
    await Promise.all(postSaleTasks);

    return res.status(201).json({
        success: true,
        message: 'Sale created',
        data: { sale },
    });
};

exports.cancelSale = async (req, res) => {
    const sale = await Sale.findOne({ _id: req.params.id, businessId: req.businessId });
    if (!sale) {
        return res.status(404).json({ success: false, message: 'Sale not found' });
    }
    if (sale.status === 'cancelled') {
        return res.status(400).json({ success: false, message: 'Sale is already cancelled' });
    }

    sale.status = 'cancelled';
    const restoreOps = sale.items
        .filter((item) => item.productId)
        .map((item) => ({
            updateOne: {
                filter: { _id: item.productId, businessId: req.businessId },
                update: { $inc: { stockQty: item.qty } },
            },
        }));

    const cancelTasks = [
        sale.save(),
        KhataEntry.findOneAndDelete({ businessId: req.businessId, saleId: sale._id, type: 'credit' }),
    ];
    if (restoreOps.length > 0) {
        cancelTasks.push(Product.bulkWrite(restoreOps));
    }
    await Promise.all(cancelTasks);

    if (sale.customerId) {
        await recomputeBalance(req.businessId, sale.customerId);
    }

    return res.json({ success: true, message: 'Sale cancelled', data: { sale } });
};

exports.deleteSale = async (req, res) => {
    const sale = await Sale.findOneAndDelete({ _id: req.params.id, businessId: req.businessId });
    if (!sale) {
        return res.status(404).json({ success: false, message: 'Sale not found' });
    }
    await Invoice.findOneAndDelete({ saleId: sale._id, businessId: req.businessId });
    return res.json({ success: true, message: 'Sale deleted', data: null });
};

const productModel = require('../models/productModel');
const { uploadToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');
const {
  paginate,
  sanitizeString,
  successResponse,
  createError,
} = require('../utils/helpers');
const {
  validateRequiredFields,
  isValidListingType,
  isValidCondition,
  isValidPrice,
  validatePagination,
} = require('../utils/validators');

/* ─────────────────────────────────────────────────────────
   GET /api/products/categories
   Public — returns all categories for filter UI
───────────────────────────────────────────────────────── */
const getCategories = async (req, res, next) => {
  try {
    const categories = await productModel.getAllCategories();
    return res.status(200).json(successResponse('Categories fetched.', { categories }));
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/products
   Public — paginated, filtered, sorted product list
───────────────────────────────────────────────────────── */
const getProducts = async (req, res, next) => {
  try {
    const {
      page, limit,
      type, category, condition,
      min_price, max_price,
      sort,
    } = req.query;

    const { page: currentPage, limit: perPage } = validatePagination(page, limit);

    // Resolve category slug → id if a slug was passed
    let categoryId = null;
    if (category) {
      const allCats = await productModel.getAllCategories();
      // Accept either a numeric id or a slug string
      const found = allCats.find(
        c => c.id === parseInt(category) || c.slug === category
      );
      if (found) categoryId = found.id;
    }

    // Total count for pagination metadata
    const countResult = await productModel.findAll({
      listing_type:   type        || null,
      category_id:    categoryId,
      condition_type: condition   || null,
      min_price:      min_price   || null,
      max_price:      max_price   || null,
      is_available:   1,
      sort:           sort        || 'newest',
      limit:          1,
      offset:         0,
      viewer_user_id: req.user?.id || null,
    });

    const { currentPage: cp, perPage: pp, totalPages, offset } = paginate(
      currentPage, perPage, countResult.total
    );

    const { products, total } = await productModel.findAll({
      listing_type:   type        || null,
      category_id:    categoryId,
      condition_type: condition   || null,
      min_price:      min_price   || null,
      max_price:      max_price   || null,
      is_available:   1,
      sort:           sort        || 'newest',
      limit:          pp,
      offset,
      viewer_user_id: req.user?.id || null,
    });

    return res.status(200).json(
      successResponse('Products fetched.', {
        products,
        pagination: {
          currentPage: cp,
          perPage:     pp,
          totalCount:  total,
          totalPages,
        },
      })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/products/:id
   Public — single product detail
───────────────────────────────────────────────────────── */
const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    const product = await productModel.findById(parseInt(id), req.user?.id || null);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    // Increment view counter (fire-and-forget)
    productModel.incrementViews(parseInt(id)).catch(() => {});

    // Related products
    const related = await productModel.findRelated(
      product.id,
      product.category_id,
      product.seller_id,
      4
    );

    return res.status(200).json(
      successResponse('Product fetched.', { product, related })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   POST /api/products
   Protected — create a new listing with optional images
───────────────────────────────────────────────────────── */
const createProduct = async (req, res, next) => {
  try {
    const {
      title, description, price,
      listing_type, condition_type,
      category_id, location,
    } = req.body;

    // ── Validation ──
    const missing = validateRequiredFields(req.body, [
      'title', 'description', 'listing_type', 'condition_type', 'category_id',
    ]);
    if (missing) {
      return res.status(400).json({ success: false, message: missing });
    }

    if (title.trim().length < 5) {
      return res.status(400).json({ success: false, message: 'Title must be at least 5 characters.' });
    }

    if (title.trim().length > 255) {
      return res.status(400).json({ success: false, message: 'Title must not exceed 255 characters.' });
    }

    if (description.trim().length < 20) {
      return res.status(400).json({ success: false, message: 'Description must be at least 20 characters.' });
    }

    if (!isValidListingType(listing_type)) {
      return res.status(400).json({ success: false, message: 'Invalid listing type. Must be sell, rent, exchange, or donate.' });
    }

    if (!isValidCondition(condition_type)) {
      return res.status(400).json({ success: false, message: 'Invalid condition. Must be new, like_new, good, fair, or poor.' });
    }

    // Price is required for sell/rent; 0 for exchange/donate
    const finalPrice = (listing_type === 'donate' || listing_type === 'exchange')
      ? 0
      : parseFloat(price);

    if (listing_type === 'sell' || listing_type === 'rent') {
      if (!isValidPrice(finalPrice) || finalPrice <= 0) {
        return res.status(400).json({ success: false, message: 'Please provide a valid price greater than 0.' });
      }
    }

    if (isNaN(parseInt(category_id))) {
      return res.status(400).json({ success: false, message: 'Please select a valid category.' });
    }

    // ── Create product record ──
    const productId = await productModel.createProduct({
      seller_id:      req.user.id,
      category_id:    parseInt(category_id),
      title:          sanitizeString(title),
      description:    description.trim(),
      price:          finalPrice,
      listing_type,
      condition_type,
      location:       location ? sanitizeString(location) : null,
    });

    // ── Upload images to Cloudinary ──
    const uploadedImages = [];
    if (req.files && req.files.length > 0) {
      for (let i = 0; i < req.files.length; i++) {
        const file      = req.files[i];
        const isPrimary = i === 0;
        try {
          const result = await uploadToCloudinary(file.buffer, 'products');
          await productModel.addProductImage(productId, result.secure_url, result.public_id, isPrimary);
          uploadedImages.push({ url: result.secure_url, public_id: result.public_id, is_primary: isPrimary });
        } catch (imgErr) {
          // Log but don't fail the whole request if one image upload fails
          console.error(`Image upload failed for product ${productId}:`, imgErr.message);
        }
      }
    }

    const product = await productModel.findById(productId, req.user.id);

    return res.status(201).json(
      successResponse('Listing created successfully!', { product })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   PUT /api/products/:id
   Protected — update an existing listing (owner only)
───────────────────────────────────────────────────────── */
const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    // ── Ownership check ──
    const owned = await productModel.isOwner(parseInt(id), req.user.id);
    if (!owned) {
      return res.status(403).json({ success: false, message: 'You are not authorised to edit this listing.' });
    }

    const {
      title, description, price,
      listing_type, condition_type,
      category_id, location,
    } = req.body;

    // Validate only the fields that were provided
    if (title && title.trim().length < 5) {
      return res.status(400).json({ success: false, message: 'Title must be at least 5 characters.' });
    }

    if (description && description.trim().length < 20) {
      return res.status(400).json({ success: false, message: 'Description must be at least 20 characters.' });
    }

    if (listing_type && !isValidListingType(listing_type)) {
      return res.status(400).json({ success: false, message: 'Invalid listing type.' });
    }

    if (condition_type && !isValidCondition(condition_type)) {
      return res.status(400).json({ success: false, message: 'Invalid condition.' });
    }

    // Recalculate price if listing_type changed or price updated
    let finalPrice = price !== undefined ? parseFloat(price) : undefined;
    const effectiveType = listing_type;
    if (effectiveType === 'donate' || effectiveType === 'exchange') {
      finalPrice = 0;
    } else if (finalPrice !== undefined && !isValidPrice(finalPrice)) {
      return res.status(400).json({ success: false, message: 'Invalid price value.' });
    }

    await productModel.updateProduct(parseInt(id), {
      title:          title          ? sanitizeString(title)          : null,
      description:    description    ? description.trim()             : null,
      price:          finalPrice,
      listing_type:   listing_type   || null,
      condition_type: condition_type || null,
      category_id:    category_id    ? parseInt(category_id)         : null,
      location:       location       ? sanitizeString(location)       : null,
    });

    // ── Handle new image uploads ──
    if (req.files && req.files.length > 0) {
      // Check existing image count
      const existingImages = await productModel.getProductImages(parseInt(id));
      const slots          = 5 - existingImages.length;

      if (slots > 0) {
        const filesToUpload = req.files.slice(0, slots);
        const noPrimary     = existingImages.length === 0;

        for (let i = 0; i < filesToUpload.length; i++) {
          try {
            const result = await uploadToCloudinary(filesToUpload[i].buffer, 'products');
            await productModel.addProductImage(
              parseInt(id),
              result.secure_url,
              result.public_id,
              noPrimary && i === 0
            );
          } catch (imgErr) {
            console.error(`Image upload failed during update:`, imgErr.message);
          }
        }
      }
    }

    const product = await productModel.findById(parseInt(id), req.user.id);

    return res.status(200).json(
      successResponse('Listing updated successfully.', { product })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   PATCH /api/products/:id/availability
   Protected — toggle is_available (owner only)
───────────────────────────────────────────────────────── */
const toggleAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { is_available } = req.body;

    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    if (is_available === undefined || is_available === null) {
      return res.status(400).json({ success: false, message: 'is_available field is required.' });
    }

    const owned = await productModel.isOwner(parseInt(id), req.user.id);
    if (!owned) {
      return res.status(403).json({ success: false, message: 'Not authorised.' });
    }

    await productModel.setAvailability(parseInt(id), parseInt(is_available) === 1);

    return res.status(200).json(
      successResponse(
        parseInt(is_available) === 1 ? 'Listing marked as available.' : 'Listing marked as unavailable.',
        { is_available: parseInt(is_available) === 1 ? 1 : 0 }
      )
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   DELETE /api/products/:id
   Protected — delete a listing and all its Cloudinary images
───────────────────────────────────────────────────────── */
const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    const owned = await productModel.isOwner(parseInt(id), req.user.id);
    if (!owned) {
      return res.status(403).json({ success: false, message: 'Not authorised to delete this listing.' });
    }

    // deleteProduct returns the images array for Cloudinary cleanup
    const images = await productModel.deleteProduct(parseInt(id));

    // Delete all images from Cloudinary (fire-and-forget per image)
    for (const img of images) {
      deleteFromCloudinary(img.public_id).catch(err => {
        console.error(`Cloudinary delete failed for ${img.public_id}:`, err.message);
      });
    }

    return res.status(200).json(
      successResponse('Listing deleted successfully.')
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   DELETE /api/products/:id/images/:imageId
   Protected — delete a single image from a listing
───────────────────────────────────────────────────────── */
const deleteProductImage = async (req, res, next) => {
  try {
    const { id, imageId } = req.params;

    if (!id || isNaN(id) || !imageId || isNaN(imageId)) {
      return res.status(400).json({ success: false, message: 'Invalid product or image ID.' });
    }

    const owned = await productModel.isOwner(parseInt(id), req.user.id);
    if (!owned) {
      return res.status(403).json({ success: false, message: 'Not authorised.' });
    }

    // Check product has more than one image before allowing deletion
    const existingImages = await productModel.getProductImages(parseInt(id));
    if (existingImages.length <= 1) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete the only image. Add another image first, or delete the listing.',
      });
    }

    const deleted = await productModel.deleteProductImage(parseInt(imageId), parseInt(id));
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Image not found.' });
    }

    // Delete from Cloudinary
    deleteFromCloudinary(deleted.public_id).catch(err => {
      console.error(`Cloudinary delete failed for ${deleted.public_id}:`, err.message);
    });

    const updatedImages = await productModel.getProductImages(parseInt(id));

    return res.status(200).json(
      successResponse('Image deleted.', { images: updatedImages })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   PATCH /api/products/:id/images/:imageId/primary
   Protected — set an image as the primary/cover image
───────────────────────────────────────────────────────── */
const setPrimaryImage = async (req, res, next) => {
  try {
    const { id, imageId } = req.params;

    if (!id || isNaN(id) || !imageId || isNaN(imageId)) {
      return res.status(400).json({ success: false, message: 'Invalid product or image ID.' });
    }

    const owned = await productModel.isOwner(parseInt(id), req.user.id);
    if (!owned) {
      return res.status(403).json({ success: false, message: 'Not authorised.' });
    }

    await productModel.setPrimaryImage(parseInt(imageId), parseInt(id));

    const images = await productModel.getProductImages(parseInt(id));

    return res.status(200).json(
      successResponse('Cover image updated.', { images })
    );
  } catch (error) {
    next(error);
  }
};

/* ─────────────────────────────────────────────────────────
   GET /api/products/my
   Protected — returns only the authenticated user's listings
───────────────────────────────────────────────────────── */
const getMyListings = async (req, res, next) => {
  try {
    const { page, limit, sort } = req.query;
    const { page: cp, limit: pp } = validatePagination(page, limit);
    const { offset } = paginate(cp, pp, 0);

    const { products, total } = await productModel.findAll({
      seller_id:      req.user.id,
      is_available:   undefined,   // show all — available AND unavailable
      sort:           sort || 'newest',
      limit:          pp,
      offset,
      viewer_user_id: req.user.id,
    });

    const { totalPages } = paginate(cp, pp, total);

    return res.status(200).json(
      successResponse('Your listings fetched.', {
        products,
        pagination: { currentPage: cp, perPage: pp, totalCount: total, totalPages },
      })
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCategories,
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  toggleAvailability,
  deleteProduct,
  deleteProductImage,
  setPrimaryImage,
  getMyListings,
};
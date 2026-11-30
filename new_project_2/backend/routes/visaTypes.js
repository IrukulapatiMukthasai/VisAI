const express = require('express');
const router = express.Router();
const { getStore } = require('../config/db');

/**
 * GET /api/visa-types
 * Returns all 7 supported countries and their corresponding visa types
 */
router.get('/', (req, res) => {
  try {
    const store = getStore();
    return res.json({
      success: true,
      countries: store.countries || [],
      visaTypes: store.visaTypes || {}
    });
  } catch (error) {
    console.error('Error fetching visa types:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve country visa categories'
    });
  }
});

/**
 * GET /api/visa-types/:countryCode
 * Returns visa types for a specific country code (e.g. US, GB, CA, AU, DE, NZ, IE)
 */
router.get('/:countryCode', (req, res) => {
  try {
    const store = getStore();
    const code = (req.params.countryCode || '').toUpperCase();
    const country = (store.countries || []).find(c => c.code === code);
    const types = (store.visaTypes || {})[code];

    if (!types) {
      return res.status(404).json({
        success: false,
        error: `Visa types for country code '${code}' not found.`
      });
    }

    return res.json({
      success: true,
      country,
      visaTypes: types
    });
  } catch (error) {
    console.error('Error fetching visa types for country:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve visa categories for country'
    });
  }
});

module.exports = router;

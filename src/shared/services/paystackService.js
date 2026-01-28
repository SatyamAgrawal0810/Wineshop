import https from 'https';
import { config } from '../../config/env.js';
import { logger } from '../logger.js';
import ApiError from '../utils/ApiError.js';

/**
 * Paystack Payment Service
 * Handles payment initialization and verification
 */
class PaystackService {
  constructor() {
    this.secretKey = config.paystack.secretKey;
    this.baseUrl = 'api.paystack.co';
  }

  /**
   * Make HTTPS request to Paystack API
   */
  async makeRequest(path, method = 'GET', data = null) {
    return new Promise((resolve, reject) => {
      const options = {
        hostname: this.baseUrl,
        port: 443,
        path,
        method,
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
          'Content-Type': 'application/json',
        },
      };

      const req = https.request(options, (res) => {
        let responseData = '';

        res.on('data', (chunk) => {
          responseData += chunk;
        });

        res.on('end', () => {
          try {
            const parsedData = JSON.parse(responseData);
            
            if (res.statusCode >= 200 && res.statusCode < 300) {
              resolve(parsedData);
            } else {
              reject(new Error(parsedData.message || 'Paystack API error'));
            }
          } catch (error) {
            reject(new Error('Failed to parse Paystack response'));
          }
        });
      });

      req.on('error', (error) => {
        reject(error);
      });

      if (data) {
        req.write(JSON.stringify(data));
      }

      req.end();
    });
  }

  /**
   * Initialize a payment transaction
   * @param {Object} orderData - Order details
   * @returns {Promise<Object>} - Payment initialization response
   */
  async initializeTransaction(orderData) {
    try {
      const { orderId, customerEmail, grandTotal, orderNumber } = orderData;

      // Convert amount to kobo (Paystack requires amount in lowest currency unit)
      // For NGN: 1 Naira = 100 kobo
      const amountInKobo = Math.round(grandTotal * 100);

      const paymentData = {
        email: customerEmail,
        amount: amountInKobo,
        currency: 'NGN', // Nigerian Naira
        // Let Paystack generate the reference automatically
        callback_url: `${config.clientUrl}/order-confirmation`,
        metadata: {
          orderId: orderId.toString(),
          orderNumber,
          custom_fields: [
            {
              display_name: 'Order Number',
              variable_name: 'order_number',
              value: orderNumber,
            },
          ],
        },
      };

      logger.info('Initializing Paystack transaction', { 
        email: customerEmail, 
        amount: grandTotal
      });

      const response = await this.makeRequest(
        '/transaction/initialize',
        'POST',
        paymentData
      );

      if (!response.status || !response.data) {
        throw new ApiError(400, 'Failed to initialize Paystack transaction');
      }

      return {
        success: true,
        authorizationUrl: response.data.authorization_url,
        accessCode: response.data.access_code,
        reference: response.data.reference,
      };
    } catch (error) {
      logger.error('Paystack initialization error:', error);
      throw new ApiError(
        500,
        `Failed to initialize payment: ${error.message}`
      );
    }
  }

  /**
   * Verify a payment transaction
   * @param {string} reference - Payment reference
   * @returns {Promise<Object>} - Verification response
   */
  async verifyTransaction(reference) {
    try {
      logger.info('Verifying Paystack transaction', { reference });

      const response = await this.makeRequest(
        `/transaction/verify/${reference}`,
        'GET'
      );

      if (!response.status || !response.data) {
        throw new ApiError(400, 'Failed to verify Paystack transaction');
      }

      const transaction = response.data;

      // Convert amount back from kobo to naira
      const amountInNaira = transaction.amount / 100;

      return {
        success: transaction.status === 'success',
        status: transaction.status,
        reference: transaction.reference,
        amount: amountInNaira,
        currency: transaction.currency,
        paidAt: transaction.paid_at,
        channel: transaction.channel,
        metadata: transaction.metadata,
        customer: {
          email: transaction.customer.email,
          customerCode: transaction.customer.customer_code,
        },
      };
    } catch (error) {
      logger.error('Paystack verification error:', error);
      throw new ApiError(
        500,
        `Failed to verify payment: ${error.message}`
      );
    }
  }

  /**
   * Get transaction details
   * @param {string} reference - Payment reference
   * @returns {Promise<Object>} - Transaction details
   */
  async getTransaction(reference) {
    try {
      const response = await this.makeRequest(
        `/transaction/verify/${reference}`,
        'GET'
      );

      return response.data;
    } catch (error) {
      logger.error('Failed to get Paystack transaction:', error);
      throw new ApiError(500, 'Failed to retrieve transaction details');
    }
  }
}

export const paystackService = new PaystackService();

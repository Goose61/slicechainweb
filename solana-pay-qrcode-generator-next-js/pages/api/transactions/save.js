// API endpoint to save Solana Pay transactions to the main platform backend
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const {
      signature,
      amount,
      currency,
      memo,
      businessId,
      businessWallet,
      businessName,
      description,
      reference,
      timestamp,
      customerWallet
    } = req.body;

    // Validate required fields
    if (!signature || !amount || !currency || !businessId || !businessWallet) {
      return res.status(400).json({
        error: 'Missing required fields',
        required: ['signature', 'amount', 'currency', 'businessId', 'businessWallet']
      });
    }

    // Forward the transaction to the main platform backend
    const backendUrl = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.slicechain.io';
    const response = await fetch(`${backendUrl}/api/blockchain/save-qr-transaction`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        signature,
        amount: parseFloat(amount),
        currency,
        memo,
        businessId,
        businessWallet,
        businessName,
        description,
        reference,
        timestamp,
        customerWallet,
        source: 'qr-generator'
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Backend API error:', errorData);
      return res.status(response.status).json({
        error: 'Failed to save transaction to backend',
        details: errorData
      });
    }

    const data = await response.json();
    console.log('Transaction saved successfully:', data);

    return res.status(200).json({
      success: true,
      message: 'Transaction saved successfully',
      data
    });

  } catch (error) {
    console.error('Error saving transaction:', error);
    return res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
}

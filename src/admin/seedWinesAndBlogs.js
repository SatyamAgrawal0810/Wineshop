import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fetch from 'node-fetch';
import FormData from 'form-data';
import { Wine } from '../modules/products/wineModel.js';
import { Blog } from '../modules/blogs/blogModel.js';
import { Admin } from '../modules/auth/adminModel.js';
import { WineCategory } from '../modules/categories/categoryModel.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../../.env') });

// ImageKit configuration
const IMAGEKIT_PRIVATE_KEY = process.env.IMAGEKIT_PRIVATE_KEY;
const IMAGEKIT_PUBLIC_KEY = process.env.IMAGEKIT_PUBLIC_KEY;
const IMAGEKIT_URL_ENDPOINT = process.env.IMAGEKIT_URL_ENDPOINT;

// Function to upload image to ImageKit
async function uploadToImageKit(imageUrl, fileName, folder) {
  try {
    console.log(`Downloading image from: ${imageUrl}`);
    const response = await fetch(imageUrl);
    const buffer = await response.buffer();

    const formData = new FormData();
    formData.append('file', buffer, fileName);
    formData.append('fileName', fileName);
    formData.append('folder', folder);

    const uploadResponse = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${Buffer.from(IMAGEKIT_PRIVATE_KEY + ':').toString('base64')}`
      },
      body: formData
    });

    const result = await uploadResponse.json();
    
    if (result.url) {
      console.log(`✅ Uploaded: ${fileName}`);
      return {
        fileId: result.fileId,
        fileName: result.name,
        url: result.url,
        filePath: result.filePath,
        thumbnailUrl: result.thumbnailUrl,
        size: result.size,
        alt: fileName.replace(/\.(jpg|png|jpeg)$/, '')
      };
    } else {
      console.error('Upload failed:', result);
      return null;
    }
  } catch (error) {
    console.error(`Error uploading ${fileName}:`, error.message);
    return null;
  }
}

// Wine data with Unsplash images
const wineData = [
  {
    name: "Château Margaux 2015",
    description: "An exceptional Bordeaux blend showcasing elegance and power. This wine displays complex aromas of blackcurrant, violets, and cedar with a silky texture and remarkable aging potential.",
    category: null,
    type: "red",
    vintage: 2015,
    region: "Bordeaux, France",
    producer: "Château Margaux",
    alcohol: 13.5,
    grapeVariety: ["Cabernet Sauvignon", "Merlot", "Cabernet Franc", "Petit Verdot"],
    price: 45000,
    comparePrice: 52000,
    stock: 24,
    inStock: true,
    tastingNotes: "Deep ruby color. Intense aromas of blackcurrant, violets, and cedar. Full-bodied with silky tannins and a long, elegant finish.",
    foodPairing: "Perfect with grilled ribeye steak, lamb chops, aged cheeses, or wild mushroom risotto.",
    servingTemperature: "16-18°C",
    featured: true,
    bestseller: true,
    imageUrl: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=800&q=80"
  },
  {
    name: "Cloudy Bay Sauvignon Blanc 2023",
    description: "New Zealand's iconic Sauvignon Blanc, known worldwide for its vibrant tropical fruit flavors and crisp acidity. A benchmark wine from Marlborough.",
    category: null,
    type: "white",
    vintage: 2023,
    region: "Marlborough, New Zealand",
    producer: "Cloudy Bay",
    alcohol: 13.0,
    grapeVariety: ["Sauvignon Blanc"],
    price: 18500,
    comparePrice: 21000,
    stock: 48,
    inStock: true,
    tastingNotes: "Bright pale gold. Aromas of passionfruit, lime, and fresh herbs. Crisp and refreshing with tropical fruit flavors and a zesty finish.",
    foodPairing: "Excellent with fresh oysters, grilled fish, goat cheese salad, or Thai cuisine.",
    servingTemperature: "8-10°C",
    featured: true,
    newArrival: true,
    imageUrl: "https://images.unsplash.com/photo-1566995541428-563ac5d5c601?w=800&q=80"
  },
  {
    name: "Veuve Clicquot Brut Champagne",
    description: "The world's most beloved Champagne house delivers consistent quality and elegance. Golden yellow bubbles with the perfect balance of freshness and complexity.",
    category: null,
    type: "sparkling",
    vintage: null,
    region: "Champagne, France",
    producer: "Veuve Clicquot",
    alcohol: 12.0,
    grapeVariety: ["Pinot Noir", "Chardonnay", "Pinot Meunier"],
    price: 32000,
    comparePrice: 36000,
    stock: 36,
    inStock: true,
    tastingNotes: "Golden yellow with fine bubbles. Aromas of apple, pear, and brioche. Balanced and elegant with notes of vanilla and a long, creamy finish.",
    foodPairing: "Perfect as an aperitif or with caviar, smoked salmon, seafood, or light desserts.",
    servingTemperature: "6-8°C",
    featured: true,
    bestseller: true,
    imageUrl: "https://images.unsplash.com/photo-1547595628-c61a29f496f0?w=800&q=80"
  },
  {
    name: "Penfolds Grange 2018",
    description: "Australia's most celebrated wine, a powerful Shiraz that represents the pinnacle of Australian winemaking. A true icon with remarkable aging potential.",
    category: null,
    type: "red",
    vintage: 2018,
    region: "South Australia",
    producer: "Penfolds",
    alcohol: 14.5,
    grapeVariety: ["Shiraz", "Cabernet Sauvignon"],
    price: 85000,
    comparePrice: 95000,
    stock: 12,
    inStock: true,
    tastingNotes: "Deep purple-black. Complex aromas of blackberry, plum, chocolate, and spice. Full-bodied with firm tannins and exceptional length.",
    foodPairing: "Pairs beautifully with braised beef short ribs, venison, rich game dishes, or mature hard cheeses.",
    servingTemperature: "16-18°C",
    featured: true,
    bestseller: true,
    imageUrl: "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=800&q=80"
  },
  {
    name: "Whispering Angel Rosé 2023",
    description: "The world's best-selling premium rosé from Provence. Pale pink color, delicate flavors, and refreshing character make it perfect for any occasion.",
    category: null,
    type: "rosé",
    vintage: 2023,
    region: "Provence, France",
    producer: "Château d'Esclans",
    alcohol: 13.0,
    grapeVariety: ["Grenache", "Cinsault", "Rolle"],
    price: 22000,
    comparePrice: 25000,
    stock: 60,
    inStock: true,
    tastingNotes: "Pale pink color. Fresh aromas of strawberry, melon, and citrus. Crisp and refreshing with subtle fruit flavors and a clean finish.",
    foodPairing: "Perfect with Mediterranean cuisine, grilled seafood, salads, or as a refreshing aperitif.",
    servingTemperature: "8-10°C",
    featured: true,
    newArrival: true,
    onSale: true,
    imageUrl: "https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?w=800&q=80"
  }
];

// Blog data with wine-related images
const blogData = [
  {
    title: "The Ultimate Guide to Wine Tasting for Beginners",
    slug: "wine-tasting-guide-for-beginners",
    excerpt: "Discover the art of wine tasting with our comprehensive guide. Learn the five S's, develop your palate, and become confident in your wine selections.",
    content: `
      <h2>Introduction to Wine Tasting</h2>
      <p>Wine tasting is more than just drinking wine—it's a sensory experience that engages all your senses. Whether you're attending your first wine tasting or want to refine your skills, this guide will help you appreciate wine on a deeper level.</p>

      <h2>The Five S's of Wine Tasting</h2>
      
      <h3>1. See (Look)</h3>
      <p>Begin by examining the wine's appearance. Hold your glass against a white background and observe the color, clarity, and viscosity. Red wines range from light ruby to deep purple, while white wines vary from pale straw to golden amber. The color can indicate the wine's age, grape variety, and winemaking process.</p>

      <h3>2. Swirl</h3>
      <p>Gently swirl the wine in your glass to release its aromas. This aerates the wine and allows volatile compounds to evaporate, making the aromas more pronounced. Notice how the wine coats the glass—these "legs" or "tears" can indicate alcohol content and body.</p>

      <h3>3. Sniff (Smell)</h3>
      <p>Take a moment to smell the wine before tasting. The aroma is crucial to your overall perception. Try to identify different scent categories: fruits, flowers, herbs, spices, earth, or oak. Don't worry if you can't name specific aromas—describing what the wine reminds you of is perfectly valid.</p>

      <h3>4. Sip</h3>
      <p>Take a small sip and let it coat your entire mouth. Notice the initial taste, the mid-palate, and the finish. Pay attention to the wine's body (light, medium, or full), acidity (crisp or soft), tannins (smooth or grippy in red wines), and sweetness level.</p>

      <h3>5. Savor</h3>
      <p>After swallowing, notice how long the flavors linger. A longer finish often indicates a higher-quality wine. Consider the balance between all elements and your overall impression.</p>

      <h2>Building Your Palate</h2>
      <p>Developing your wine palate takes time and practice. Try wines from different regions and grape varieties. Take notes on what you like and don't like. Join wine clubs or tasting groups to learn from others and discuss your experiences.</p>

      <h2>Common Wine Tasting Mistakes to Avoid</h2>
      <ul>
        <li>Wearing strong perfume or cologne that can interfere with aromas</li>
        <li>Drinking wine too cold or too warm</li>
        <li>Filling the glass too full—leave room to swirl</li>
        <li>Being intimidated—everyone's palate is different</li>
      </ul>

      <h2>Conclusion</h2>
      <p>Wine tasting is a journey, not a destination. The more you taste, the more you'll discover about your preferences and the fascinating world of wine. Remember, there's no right or wrong—trust your palate and enjoy the experience!</p>
    `,
    category: "wine-education",
    tags: ["wine tasting", "beginners guide", "wine appreciation", "sommelier tips"],
    status: "published",
    featured: true,
    metaTitle: "Wine Tasting Guide for Beginners | Learn the Five S's",
    metaDescription: "Master the art of wine tasting with our beginner-friendly guide. Learn professional techniques, develop your palate, and gain confidence in wine selection.",
    metaKeywords: ["wine tasting", "wine guide", "wine appreciation", "how to taste wine"],
    imageUrl: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=1200&q=80"
  },
  {
    title: "Bordeaux vs Burgundy: Understanding France's Two Greatest Wine Regions",
    slug: "bordeaux-vs-burgundy-wine-regions",
    excerpt: "Explore the fascinating differences between Bordeaux and Burgundy, two of France's most prestigious wine regions, and learn what makes each unique.",
    content: `
      <h2>A Tale of Two Regions</h2>
      <p>Bordeaux and Burgundy represent the pinnacle of French winemaking, yet they couldn't be more different. Understanding these regions will deepen your appreciation for wine and help you make better selections.</p>

      <h2>Bordeaux: The Art of Blending</h2>
      <p>Located in southwestern France, Bordeaux is famous for its blended wines. The region's maritime climate creates ideal conditions for multiple grape varieties to thrive together.</p>

      <h3>Key Characteristics:</h3>
      <ul>
        <li><strong>Grapes:</strong> Primarily Cabernet Sauvignon, Merlot, Cabernet Franc</li>
        <li><strong>Style:</strong> Structured, powerful, age-worthy</li>
        <li><strong>Notable Areas:</strong> Médoc, Pomerol, Saint-Émilion</li>
        <li><strong>Classification:</strong> Based on châteaux (estates)</li>
      </ul>

      <h2>Burgundy: The Pursuit of Terroir</h2>
      <p>Burgundy, in eastern France, focuses on single-variety wines that express their specific terroir. The region's continental climate creates wines of elegance and finesse.</p>

      <h3>Key Characteristics:</h3>
      <ul>
        <li><strong>Grapes:</strong> Pinot Noir (red), Chardonnay (white)</li>
        <li><strong>Style:</strong> Elegant, complex, terroir-driven</li>
        <li><strong>Notable Areas:</strong> Côte de Nuits, Côte de Beaune, Chablis</li>
        <li><strong>Classification:</strong> Based on individual vineyard plots</li>
      </ul>

      <h2>The Price Difference</h2>
      <p>Burgundy wines often command higher prices due to smaller production volumes and fragmented ownership. A single Bordeaux château might produce hundreds of thousands of bottles, while a Burgundy producer might make just a few thousand.</p>

      <h2>Food Pairing</h2>
      <p><strong>Bordeaux:</strong> Rich, hearty dishes like beef, lamb, and game. The tannins and structure stand up to bold flavors.</p>
      <p><strong>Burgundy:</strong> More delicate preparations—duck, salmon, mushroom dishes, and roasted chicken complement the wine's elegance.</p>

      <h2>Which Should You Choose?</h2>
      <p>Both regions produce exceptional wines, and your choice depends on personal preference and occasion. Bordeaux offers more consistency and value at entry levels, while Burgundy provides unparalleled expression of terroir for those willing to explore.</p>
    `,
    category: "wine-education",
    tags: ["Bordeaux", "Burgundy", "French wine", "wine regions", "wine comparison"],
    status: "published",
    featured: true,
    metaTitle: "Bordeaux vs Burgundy: Complete Guide to French Wine Regions",
    metaDescription: "Discover the key differences between Bordeaux and Burgundy wine regions. Learn about their grapes, styles, and which wines to choose.",
    metaKeywords: ["Bordeaux wine", "Burgundy wine", "French wine regions", "wine comparison"],
    imageUrl: "https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?w=1200&q=80"
  },
  {
    title: "The Perfect Wine and Food Pairing Guide",
    slug: "wine-food-pairing-guide",
    excerpt: "Master the art of pairing wine with food. Learn the principles that create harmonious combinations and elevate your dining experience.",
    content: `
      <h2>The Science Behind Pairing</h2>
      <p>Wine and food pairing isn't just about tradition—it's about creating balance and enhancing flavors. Understanding basic principles will help you create memorable combinations.</p>

      <h2>The Six Basic Principles</h2>

      <h3>1. Match Weight with Weight</h3>
      <p>Light wines pair with lighter dishes, while full-bodied wines complement richer foods. A delicate Pinot Grigio would be overwhelmed by a heavy steak, just as a bold Cabernet would overpower delicate fish.</p>

      <h3>2. Acid Cuts Through Fat</h3>
      <p>High-acid wines like Sauvignon Blanc or Chianti cleanse your palate when eating rich, fatty foods. Try Champagne with fried foods or Sangiovese with pizza.</p>

      <h3>3. Sweet with Sweet</h3>
      <p>Your wine should be sweeter than your dessert, or the wine will taste bitter. Sauternes with crème brûlée or Port with chocolate are classic combinations.</p>

      <h3>4. Consider the Sauce</h3>
      <p>Often, the sauce matters more than the protein. A chicken dish with cream sauce calls for Chardonnay, while the same chicken with tomato sauce might prefer Chianti.</p>

      <h3>5. Regional Pairings Work</h3>
      <p>Foods and wines from the same region often pair naturally—Italian wine with Italian food, Spanish wine with tapas. Centuries of culinary evolution create natural harmony.</p>

      <h3>6. Complement or Contrast</h3>
      <p>You can either match similar flavors (complement) or choose opposite profiles (contrast). Both approaches work—it depends on the desired effect.</p>

      <h2>Classic Pairings to Try</h2>
      <ul>
        <li><strong>Oysters + Champagne:</strong> Salty meets crisp bubbles</li>
        <li><strong>Steak + Cabernet Sauvignon:</strong> Rich protein meets bold tannins</li>
        <li><strong>Salmon + Pinot Noir:</strong> Delicate fish with light red wine</li>
        <li><strong>Goat Cheese + Sauvignon Blanc:</strong> Tangy meets herbaceous</li>
        <li><strong>Dark Chocolate + Port:</strong> Rich meets sweet</li>
      </ul>

      <h2>Common Pairing Mistakes</h2>
      <ul>
        <li>Red wine with delicate fish (tannins clash with seafood)</li>
        <li>Ignoring spice levels (spicy food needs off-dry wines)</li>
        <li>Forgetting about vegetables (they need consideration too)</li>
      </ul>

      <h2>Trust Your Palate</h2>
      <p>While guidelines help, personal preference matters most. Experiment, take notes, and discover what works for you. The best pairing is the one you enjoy!</p>
    `,
    category: "wine-education",
    tags: ["wine pairing", "food and wine", "wine guide", "dining tips"],
    status: "published",
    featured: true,
    metaTitle: "Wine and Food Pairing Guide | Perfect Combinations",
    metaDescription: "Learn the principles of wine and food pairing. Discover classic combinations and create harmonious dining experiences.",
    metaKeywords: ["wine pairing", "food pairing", "wine and food", "pairing guide"],
    imageUrl: "https://images.unsplash.com/photo-1566995541428-563ac5d5c601?w=1200&q=80"
  },
  {
    title: "Understanding Wine Labels: A Comprehensive Decoder",
    slug: "understanding-wine-labels-guide",
    excerpt: "Demystify wine labels and shop with confidence. Learn what all those terms mean and how to find wines you'll love.",
    content: `
      <h2>Breaking Down the Label</h2>
      <p>Wine labels can seem intimidating, filled with unfamiliar terms and multiple languages. This guide will help you decode the essential information and make informed choices.</p>

      <h2>Essential Label Information</h2>

      <h3>Producer/Winery Name</h3>
      <p>Usually the most prominent text on the label. Reputable producers maintain consistent quality, so finding producers you like is valuable.</p>

      <h3>Region/Appellation</h3>
      <p>Indicates where the grapes were grown. In many European wines, this tells you the grape variety and style. For example, "Chianti" means Sangiovese grapes from Tuscany.</p>

      <h3>Vintage</h3>
      <p>The year the grapes were harvested. Some wines are non-vintage (NV), meaning they're a blend of multiple years, common in Champagne.</p>

      <h3>Alcohol Content</h3>
      <p>Listed as a percentage (ABV). Generally, higher alcohol means a fuller-bodied wine. Most table wines range from 12-15%.</p>

      <h3>Grape Variety</h3>
      <p>New World wines (USA, Australia, Chile) typically list the grape prominently. Old World wines (France, Italy, Spain) often indicate the grape through region name.</p>

      <h2>Common Label Terms Explained</h2>

      <h3>Quality Designations</h3>
      <ul>
        <li><strong>Reserve/Reserva:</strong> Often indicates higher quality or longer aging, but not legally regulated in all countries</li>
        <li><strong>Grand Cru/Premier Cru:</strong> French classification for top-tier vineyards</li>
        <li><strong>DOC/DOCG:</strong> Italian quality designations (DOCG is higher)</li>
        <li><strong>Estate Bottled:</strong> Grapes grown and wine made at the same property</li>
      </ul>

      <h3>Winemaking Terms</h3>
      <ul>
        <li><strong>Oak-Aged:</strong> Wine aged in oak barrels, adding vanilla and toast notes</li>
        <li><strong>Sur lie:</strong> Aged on yeast sediment for richer texture</li>
        <li><strong>Unfiltered:</strong> More body and flavor, may have sediment</li>
        <li><strong>Organic/Biodynamic:</strong> Specific farming practices</li>
      </ul>

      <h2>Regional Labeling Styles</h2>

      <h3>France</h3>
      <p>Labels focus on region rather than grape. "Chablis" means Chardonnay, "Sancerre" means Sauvignon Blanc.</p>

      <h3>Italy</h3>
      <p>Mix of regional and varietal names. "Barolo" is Nebbiolo, while "Chianti" is Sangiovese.</p>

      <h3>USA/Australia</h3>
      <p>Typically varietally labeled—the grape variety is prominently displayed.</p>

      <h2>Back Label Clues</h2>
      <p>Don't ignore the back label! It often contains tasting notes, food pairing suggestions, and information about the winemaking process.</p>

      <h2>Tips for Shopping</h2>
      <ul>
        <li>Look for specific region names within countries</li>
        <li>Pay attention to importer names—quality importers select good wines</li>
        <li>Vintage matters more for some wines than others</li>
        <li>Don't be swayed by fancy labels—focus on the information</li>
      </ul>
    `,
    category: "wine-education",
    tags: ["wine labels", "wine shopping", "wine terms", "buying guide"],
    status: "published",
    featured: false,
    metaTitle: "Wine Label Guide | Understanding Wine Labels",
    metaDescription: "Learn to decode wine labels like a pro. Understand key terms, regions, and quality indicators to shop with confidence.",
    metaKeywords: ["wine labels", "understanding wine", "wine terms", "wine guide"],
    imageUrl: "https://images.unsplash.com/photo-1547595628-c61a29f496f0?w=1200&q=80"
  },
  {
    title: "Building Your First Wine Collection: A Beginner's Strategy",
    slug: "building-wine-collection-beginners",
    excerpt: "Start your wine collection the right way. Learn what to buy, how to store it, and when to drink it with our expert guide.",
    content: `
      <h2>Why Collect Wine?</h2>
      <p>Building a wine collection isn't just for connoisseurs—it's about having the right wine for any occasion and watching wines develop complexity over time. Here's how to start smart.</p>

      <h2>Setting Your Budget</h2>
      <p>Start with a realistic monthly budget. Even $200-300 per month can build a respectable collection. Allocate:
      <ul>
        <li>50% for everyday drinking wines ($15-25)</li>
        <li>30% for special occasion wines ($30-50)</li>
        <li>20% for age-worthy investment wines ($50+)</li>
      </ul></p>

      <h2>Essential Categories to Cover</h2>

      <h3>1. Sparkling Wine (2-3 bottles)</h3>
      <p>Always have Champagne or quality Prosecco on hand. Celebrations happen unexpectedly!</p>

      <h3>2. Light White Wine (4-6 bottles)</h3>
      <p>Sauvignon Blanc, Pinot Grigio, or Albariño for warm weather and light dishes.</p>

      <h3>3. Full White Wine (3-4 bottles)</h3>
      <p>Chardonnay or White Burgundy for richer fish and chicken dishes.</p>

      <h3>4. Rosé (2-3 bottles)</h3>
      <p>Essential for summer and versatile with many foods.</p>

      <h3>5. Light Red Wine (4-6 bottles)</h3>
      <p>Pinot Noir or Beaujolais for lighter meats and can serve slightly chilled.</p>

      <h3>6. Medium Red Wine (6-8 bottles)</h3>
      <p>Merlot, Chianti, or Rioja—your everyday red wine workhorses.</p>

      <h3>7. Full-Bodied Red (4-6 bottles)</h3>
      <p>Cabernet Sauvignon, Bordeaux, or Barolo for special occasions.</p>

      <h3>8. Dessert Wine (1-2 bottles)</h3>
      <p>Port, Sauternes, or late harvest wine for after dinner.</p>

      <h2>Storage Essentials</h2>

      <h3>Temperature</h3>
      <p>Ideal: 55°F (13°C). Consistency matters more than exact temperature. Avoid fluctuations.</p>

      <h3>Humidity</h3>
      <p>Keep humidity around 70% to prevent corks from drying out. Too much can damage labels.</p>

      <h3>Position</h3>
      <p>Store bottles on their sides to keep corks moist. Exception: screw caps can stand upright.</p>

      <h3>Light</h3>
      <p>Keep wine in darkness. UV rays can damage wine, causing premature aging.</p>

      <h3>Vibration</h3>
      <p>Minimize movement and vibration. Don't store near washing machines or major appliances.</p>

      <h2>What to Buy Now</h2>

      <h3>Ready-to-Drink Wines</h3>
      <p>Most wines (80%+) are made to drink within 1-2 years. These should form the bulk of your collection.</p>

      <h3>Age-Worthy Wines</h3>
      <p>Consider collecting:
      <ul>
        <li>Bordeaux from good vintages</li>
        <li>Red Burgundy</li>
        <li>Barolo and Barbaresco</li>
        <li>Vintage Port</li>
        <li>Quality Riesling</li>
      </ul></p>

      <h2>Organization Tips</h2>
      <ul>
        <li>Keep a spreadsheet or use wine apps like CellarTracker</li>
        <li>Note purchase date, price, and drinking window</li>
        <li>Organize by type, then by drinking timeline</li>
        <li>Label shelves clearly</li>
      </ul>

      <h2>Common Mistakes to Avoid</h2>
      <ul>
        <li>Storing wine in the kitchen (too warm)</li>
        <li>Buying only expensive wines (you'll never drink them!)</li>
        <li>Not tracking your inventory</li>
        <li>Forgetting to actually drink your wine</li>
      </ul>

      <h2>When to Drink Your Wines</h2>
      <p>Most wines don't improve with age. When in doubt, drink sooner rather than later. Better to drink a wine slightly young than over-aged.</p>

      <h2>Growing Your Collection</h2>
      <p>Once you've established your core collection, explore:
      <ul>
        <li>Wines from different regions</li>
        <li>Different producers of grapes you love</li>
        <li>Older vintages to understand aging</li>
        <li>Natural or orange wines for variety</li>
      </ul></p>

      <p>Remember: The best wine collection is one you actually enjoy drinking. Don't be intimidated—start small, learn as you go, and most importantly, have fun!</p>
    `,
    category: "wine-education",
    tags: ["wine collection", "wine storage", "buying wine", "wine cellar", "investment wine"],
    status: "published",
    featured: true,
    metaTitle: "Building Your First Wine Collection | Beginner's Guide",
    metaDescription: "Learn how to start your wine collection with proper storage, smart purchasing strategies, and essential categories to cover.",
    metaKeywords: ["wine collection", "wine cellar", "wine storage", "collecting wine"],
    imageUrl: "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=1200&q=80"
  }
];

async function seedData() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Find admin user
    const admin = await Admin.findOne({ email: process.env.ADMIN_EMAIL });
    if (!admin) {
      console.error('❌ Admin user not found. Please run the admin seed first.');
      process.exit(1);
    }
    console.log(`✅ Found admin user: ${admin.email}`);

    // Get or create a default wine category
    let defaultCategory = await WineCategory.findOne();
    if (!defaultCategory) {
      defaultCategory = await WineCategory.create({
        name: 'Premium Wines',
        slug: 'premium-wines',
        description: 'Premium wine selection',
        isActive: true
      });
      console.log('✅ Created default wine category');
    }
    console.log(`✅ Using category: ${defaultCategory.name}`);

    // Clear existing data
    console.log('\n🗑️  Clearing existing wines and blogs...');
    await Wine.deleteMany({});
    await Blog.deleteMany({});
    console.log('✅ Cleared existing data');

    // Seed Wines
    console.log('\n🍷 Seeding wines...');
    for (const wine of wineData) {
      try {
        console.log(`\nProcessing wine: ${wine.name}`);
        
        // Upload image to ImageKit
        const fileName = `wine_${Date.now()}_${wine.name.replace(/\s+/g, '_').toLowerCase()}.jpg`;
        const uploadedImage = await uploadToImageKit(wine.imageUrl, fileName, '/winestitute/products');
        
        if (!uploadedImage) {
          console.log(`⚠️  Skipping ${wine.name} - image upload failed`);
          continue;
        }

        // Create wine with uploaded image
        const { imageUrl, ...wineWithoutUrl } = wine;
        const newWine = await Wine.create({
          ...wineWithoutUrl,
          category: defaultCategory._id,
          images: [uploadedImage],
          status: 'active'
        });

        console.log(`✅ Created wine: ${newWine.name}`);
      } catch (error) {
        console.error(`❌ Error creating wine ${wine.name}:`, error.message);
      }
    }

    // Seed Blogs
    console.log('\n📝 Seeding blogs...');
    for (const blog of blogData) {
      try {
        console.log(`\nProcessing blog: ${blog.title}`);
        
        // Upload featured image to ImageKit
        const fileName = `blog_${Date.now()}_${blog.slug}.jpg`;
        const uploadedImage = await uploadToImageKit(blog.imageUrl, fileName, '/winestitute/blogs');
        
        if (!uploadedImage) {
          console.log(`⚠️  Skipping ${blog.title} - image upload failed`);
          continue;
        }

        // Create blog with uploaded image
        const { imageUrl, ...blogWithoutUrl } = blog;
        const newBlog = await Blog.create({
          ...blogWithoutUrl,
          featuredImage: uploadedImage.url,
          author: admin._id,
          publishedAt: new Date()
        });

        console.log(`✅ Created blog: ${newBlog.title}`);
      } catch (error) {
        console.error(`❌ Error creating blog ${blog.title}:`, error.message);
      }
    }

    console.log('\n✅ Seeding completed successfully!');
    console.log(`\n📊 Summary:`);
    const wineCount = await Wine.countDocuments();
    const blogCount = await Blog.countDocuments();
    console.log(`   - Wines created: ${wineCount}`);
    console.log(`   - Blogs created: ${blogCount}`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding error:', error);
    process.exit(1);
  }
}

// Run seeder
seedData();

import mongoose from 'mongoose';

const TaxonomySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  category: { type: String, default: 'General' },
  description: { type: String, default: '' },
  popularity: { type: Number, default: 0 }
});

export default mongoose.model('Taxonomy', TaxonomySchema);

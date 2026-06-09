import mongoose from 'mongoose';

const AttendeeSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  name: { type: String, trim: true, default: null },
  email: { type: String, trim: true, default: null },
  // Added field to store the path to the payment proof screenshot
  paymentScreenshot: { type: String, trim: true, default: null }, 
  joinedAt: { type: Date, default: Date.now },
});

const EventSchema = new mongoose.Schema({
  title: { 
    type: String, 
    required: true,
    trim: true,
  },
  description: { 
    type: String, 
    required: true,
  },
  // FIX 1: Removed 'required: true' to make host optional
  host: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    default: null 
  },
  category: { 
    type: String, 
    required: true 
  },
  date: { 
    type: Date, 
    required: true 
  },
  endDate: { 
    type: Date 
  },
  location: {
    venue: { type: String, trim: true },
    address: { type: String, trim: true },
    city: { type: String, trim: true },
    coordinates: {
      lat: { type: Number },
      lng: { type: Number }
    }
  },
  isOnline: { 
    type: Boolean, 
    default: false 
  },
  meetingLink: { 
    type: String 
  },
  maxAttendees: { 
    type: Number,
    min: 1
  },
  attendees: [AttendeeSchema],
  image: { 
    type: String 
  },
  tags: [String],

  // price stored as integer cents (e.g. 1500 => $15.00)
  price: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Added field to store the Event's QR image URL/path
  qrPaymentImage: {
    type: String, 
    trim: true 
  },

  status: { 
    type: String, 
    enum: ['upcoming', 'ongoing', 'completed', 'cancelled'], 
    default: 'upcoming' 
  },
}, { timestamps: true });

export default mongoose.model('Event', EventSchema);
import React, { useState } from 'react';
import { X, MapPin, AlertCircle, Phone, User, Siren, Hospital } from 'lucide-react';

const AmbulanceModal = ({ isOpen, onClose, onSubmit, patient, hospitals = [] }) => {
  const [formData, setFormData] = useState({
    patient_name: patient?.name || '',
    contact_number: patient?.phone || '',
    pickup_address: '',
    emergency_level: 'Critical',
    hospital_id: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onSubmit({
        ...formData,
        patient_id: patient?.user_id,
      });
      onClose();
    } catch (error) {
      console.error("Booking failed:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose} />
      
      <div className="relative w-full max-w-xl bg-card border border-border rounded-3xl shadow-glow overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-6 border-b border-border flex items-center justify-between bg-critical/5">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-critical/10 text-critical grid place-items-center pulse-ring">
              <Siren className="size-5" />
            </div>
            <div>
              <h2 className="text-xl font-display font-bold text-critical">Request Ambulance</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Emergency dispatch unit</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-muted transition-colors">
            <X className="size-5 text-muted-foreground" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label icon={User}>Patient Name</Label>
                <input
                  required
                  type="text"
                  name="patient_name"
                  value={formData.patient_name}
                  onChange={handleChange}
                  placeholder="Enter patient name"
                  className="w-full mt-1.5 p-3 rounded-xl bg-secondary border border-transparent focus:border-ring focus:outline-none text-sm"
                />
              </div>
              <div>
                <Label icon={Phone}>Contact Number</Label>
                <input
                  required
                  type="tel"
                  name="contact_number"
                  value={formData.contact_number}
                  onChange={handleChange}
                  placeholder="Enter phone number"
                  className="w-full mt-1.5 p-3 rounded-xl bg-secondary border border-transparent focus:border-ring focus:outline-none text-sm"
                />
              </div>
            </div>

            <div>
              <Label icon={MapPin}>Pickup Address</Label>
              <textarea
                required
                name="pickup_address"
                value={formData.pickup_address}
                onChange={handleChange}
                placeholder="Enter precise location for ambulance..."
                className="w-full mt-1.5 p-3 rounded-xl bg-secondary border border-transparent focus:border-ring focus:outline-none text-sm min-h-[80px] resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label icon={AlertCircle}>Severity / Priority</Label>
                <select
                  name="emergency_level"
                  value={formData.emergency_level}
                  onChange={handleChange}
                  className="w-full mt-1.5 p-3 rounded-xl bg-secondary border border-transparent focus:border-ring focus:outline-none text-sm appearance-none"
                >
                  <option value="Critical">Critical (Life Threatening)</option>
                  <option value="High">High (Serious Condition)</option>
                  <option value="Medium">Medium (Urgent Care)</option>
                  <option value="Low">Low (Routine Transfer)</option>
                </select>
              </div>
              <div>
                <Label icon={Hospital}>Target Hospital (Optional)</Label>
                <select
                  name="hospital_id"
                  value={formData.hospital_id}
                  onChange={handleChange}
                  className="w-full mt-1.5 p-3 rounded-xl bg-secondary border border-transparent focus:border-ring focus:outline-none text-sm appearance-none"
                >
                  <option value="">Select nearest automatically</option>
                  {hospitals.map(h => (
                    <option key={h.hospital_id || h.id} value={h.hospital_id || h.id}>
                      {h.hospital_name || h.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </form>

        <div className="p-6 border-t border-border flex items-center justify-end gap-3 bg-muted/10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium hover:text-primary transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="px-6 py-2.5 rounded-xl bg-critical text-critical-foreground font-semibold text-sm hover:bg-critical/90 transition-all shadow-glow disabled:opacity-50"
          >
            {isSubmitting ? 'Dispatching...' : 'Dispatch Ambulance'}
          </button>
        </div>
      </div>
    </div>
  );
};

const Label = ({ children, icon: Icon }) => (
  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 ml-1">
    <Icon className="size-3.5" /> {children}
  </label>
);

export default AmbulanceModal;

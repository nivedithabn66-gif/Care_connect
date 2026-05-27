import React, { useState } from 'react';
import { X, Calendar, Clock, AlertCircle, FileText, User, Mail, Phone } from 'lucide-react';

const AppointmentModal = ({ isOpen, onClose, onSubmit, patient, hospital }) => {
  const [formData, setFormData] = useState({
    symptoms: '',
    appointment_date: '',
    appointment_time: '',
    emergency_level: 'Low',
    notes: '',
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
        patient_name: patient.name,
        patient_email: patient.email,
        patient_phone: patient.phone || 'N/A',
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
        <div className="p-6 border-b border-border flex items-center justify-between bg-primary/5">
          <div>
            <h2 className="text-xl font-display font-bold">Book Appointment</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Requesting care at <span className="text-primary font-semibold">{hospital?.hospital_name}</span></p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-muted transition-colors">
            <X className="size-5 text-muted-foreground" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          {/* Read-only Patient Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-muted/30 border border-border">
            <InfoField icon={User} label="Patient Name" value={patient.name} />
            <InfoField icon={Mail} label="Email" value={patient.email} />
            <InfoField icon={Phone} label="Contact" value={patient.phone || 'Not provided'} />
          </div>

          {/* Form Inputs */}
          <div className="space-y-4">
            <div>
              <Label icon={AlertCircle}>Symptoms</Label>
              <textarea
                required
                name="symptoms"
                value={formData.symptoms}
                onChange={handleChange}
                placeholder="Briefly describe your current condition..."
                className="w-full mt-1.5 p-3 rounded-xl bg-secondary border border-transparent focus:border-ring focus:outline-none text-sm min-h-[80px] resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label icon={Calendar}>Preferred Date</Label>
                <input
                  required
                  type="date"
                  name="appointment_date"
                  value={formData.appointment_date}
                  onChange={handleChange}
                  className="w-full mt-1.5 p-3 rounded-xl bg-secondary border border-transparent focus:border-ring focus:outline-none text-sm"
                />
              </div>
              <div>
                <Label icon={Clock}>Preferred Time</Label>
                <input
                  required
                  type="time"
                  name="appointment_time"
                  value={formData.appointment_time}
                  onChange={handleChange}
                  className="w-full mt-1.5 p-3 rounded-xl bg-secondary border border-transparent focus:border-ring focus:outline-none text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label icon={AlertCircle}>Emergency Level</Label>
                <select
                  name="emergency_level"
                  value={formData.emergency_level}
                  onChange={handleChange}
                  className="w-full mt-1.5 p-3 rounded-xl bg-secondary border border-transparent focus:border-ring focus:outline-none text-sm appearance-none"
                >
                  <option value="Low">Low (Routine Checkup)</option>
                  <option value="Medium">Medium (Urgent Care)</option>
                  <option value="High">High (Serious Condition)</option>
                  <option value="Critical">Critical (Life Threatening)</option>
                </select>
              </div>
            </div>

            <div>
              <Label icon={FileText}>Additional Notes (Optional)</Label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                placeholder="Any other details for the medical staff..."
                className="w-full mt-1.5 p-3 rounded-xl bg-secondary border border-transparent focus:border-ring focus:outline-none text-sm min-h-[60px] resize-none"
              />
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
            className="px-6 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-all shadow-soft disabled:opacity-50"
          >
            {isSubmitting ? 'Confirming...' : 'Confirm Appointment'}
          </button>
        </div>
      </div>
    </div>
  );
};

const InfoField = ({ icon: Icon, label, value }) => (
  <div className="flex flex-col">
    <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-1">
      <Icon className="size-3" /> {label}
    </span>
    <span className="text-xs font-semibold mt-0.5 truncate">{value}</span>
  </div>
);

const Label = ({ children, icon: Icon }) => (
  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 ml-1">
    <Icon className="size-3.5" /> {children}
  </label>
);

export default AppointmentModal;
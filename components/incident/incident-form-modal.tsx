'use client';

import { useState, forwardRef, useImperativeHandle, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, X } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Incident, IncidentFormData } from '@/types/incident';
import { incidentService } from '@/services/incident.service';

interface IncidentFormModalProps {
  onSubmit?: () => void;
}

export interface IncidentFormModalRef {
  openModal: (incident?: Incident) => void;
}

const IncidentFormModal = forwardRef<IncidentFormModalRef, IncidentFormModalProps>(
  ({ onSubmit }, ref) => {
    const [isOpen, setIsOpen] = useState(false);
    const [editingIncident, setEditingIncident] = useState<Incident | null>(null);
    const [formData, setFormData] = useState<IncidentFormData>({
      title: '',
      description: '',
      incidentType: 'other',
      severity: 'low',
      priority: 'normal',
      incidentDate: new Date(),
      incidentTime: '',
      location: '',
      exactLocation: '',
      reportedBy: '',
      involvedPersonnel: [],
      witnesses: [],
      injuriesReported: false,
      propertyDamage: false,
      weaponsInvolved: false,
      evidenceCollected: false,
      immediateActions: '',
      regulatoryReporting: false
    });
    const [personnelInput, setPersonnelInput] = useState('');
    const [witnessInput, setWitnessInput] = useState('');
    const [weaponInput, setWeaponInput] = useState('');
    const [equipmentInput, setEquipmentInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [locations, setLocations] = useState<string[]>([]);
    const [personnel, setPersonnel] = useState<string[]>([]);

    useImperativeHandle(ref, () => ({
      openModal: (incident?: Incident) => {
        if (incident) {
          setEditingIncident(incident);
          setFormData({
            ...incident,
            incidentDate: new Date(incident.incidentDate)
          });
        } else {
          setEditingIncident(null);
          setFormData({
            title: '',
            description: '',
            incidentType: 'other',
            severity: 'low',
            priority: 'normal',
            incidentDate: new Date(),
            incidentTime: '',
            location: '',
            exactLocation: '',
            reportedBy: '',
            involvedPersonnel: [],
            witnesses: [],
            injuriesReported: false,
            propertyDamage: false,
            weaponsInvolved: false,
            evidenceCollected: false,
            immediateActions: '',
            regulatoryReporting: false
          });
        }
        setIsOpen(true);
      }
    }));

    useEffect(() => {
      if (isOpen) {
        fetchDropdownData();
      }
    }, [isOpen]);

    const fetchDropdownData = async () => {
      try {
        const [locationsData, personnelData] = await Promise.all([
          incidentService.getLocations(),
          incidentService.getPersonnel()
        ]);
        setLocations(locationsData);
        setPersonnel(personnelData);
      } catch (error) {
        console.error('Error fetching dropdown data:', error);
      }
    };

    const handleInputChange = (field: keyof IncidentFormData, value: string | boolean | Date | string[]) => {
      setFormData(prev => ({
        ...prev,
        [field]: value
      }));
    };

    const addPersonnel = () => {
      if (personnelInput.trim() && !formData.involvedPersonnel.includes(personnelInput.trim())) {
        setFormData(prev => ({
          ...prev,
          involvedPersonnel: [...prev.involvedPersonnel, personnelInput.trim()]
        }));
        setPersonnelInput('');
      }
    };

    const removePersonnel = (person: string) => {
      setFormData(prev => ({
        ...prev,
        involvedPersonnel: prev.involvedPersonnel.filter(p => p !== person)
      }));
    };

    const addWitness = () => {
      if (witnessInput.trim() && !formData.witnesses.includes(witnessInput.trim())) {
        setFormData(prev => ({
          ...prev,
          witnesses: [...prev.witnesses, witnessInput.trim()]
        }));
        setWitnessInput('');
      }
    };

    const removeWitness = (witness: string) => {
      setFormData(prev => ({
        ...prev,
        witnesses: prev.witnesses.filter(w => w !== witness)
      }));
    };

    const addWeapon = () => {
      if (weaponInput.trim()) {
        const current = formData.weaponIds || [];
        if (!current.includes(weaponInput.trim())) {
          setFormData(prev => ({
            ...prev,
            weaponIds: [...current, weaponInput.trim()]
          }));
        }
        setWeaponInput('');
      }
    };

    const removeWeapon = (weaponId: string) => {
      setFormData(prev => ({
        ...prev,
        weaponIds: (prev.weaponIds || []).filter(w => w !== weaponId)
      }));
    };

    const addEquipment = () => {
      if (equipmentInput.trim()) {
        const current = formData.equipmentInvolved || [];
        if (!current.includes(equipmentInput.trim())) {
          setFormData(prev => ({
            ...prev,
            equipmentInvolved: [...current, equipmentInput.trim()]
          }));
        }
        setEquipmentInput('');
      }
    };

    const removeEquipment = (equipment: string) => {
      setFormData(prev => ({
        ...prev,
        equipmentInvolved: (prev.equipmentInvolved || []).filter(e => e !== equipment)
      }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setLoading(true);
      
      try {
        if (editingIncident) {
          await incidentService.updateIncident(editingIncident.id, formData);
        } else {
          await incidentService.createIncident(formData);
        }
        
        setIsOpen(false);
        onSubmit?.();
      } catch (error) {
        console.error('Error saving incident:', error);
      } finally {
        setLoading(false);
      }
    };

    const handleCancel = () => {
      setIsOpen(false);
      setEditingIncident(null);
    };

    return (
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingIncident ? 'Edit Incident Report' : 'Create New Incident Report'}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Basic Information</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Incident Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => handleInputChange('title', e.target.value)}
                    placeholder="Brief description of the incident"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="incidentType">Incident Type *</Label>
                  <Select 
                    value={formData.incidentType} 
                    onValueChange={(value) => handleInputChange('incidentType', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="security">Security</SelectItem>
                      <SelectItem value="safety">Safety</SelectItem>
                      <SelectItem value="equipment">Equipment</SelectItem>
                      <SelectItem value="personnel">Personnel</SelectItem>
                      <SelectItem value="compliance">Compliance</SelectItem>
                      <SelectItem value="weapon">Weapon</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="severity">Severity *</Label>
                  <Select 
                    value={formData.severity} 
                    onValueChange={(value) => handleInputChange('severity', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="critical">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="priority">Priority *</Label>
                  <Select 
                    value={formData.priority} 
                    onValueChange={(value) => handleInputChange('priority', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  placeholder="Detailed description of what happened"
                  rows={4}
                  required
                />
              </div>
            </div>

            {/* Date and Time */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Date and Time</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Incident Date *</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !formData.incidentDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />

                        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                        {formData.incidentDate ? format(formData.incidentDate as any, "PPP") : "Pick a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        selected={formData.incidentDate as any}
                        onSelect={(date) => handleInputChange('incidentDate', date || new Date())}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="incidentTime">Incident Time</Label>
                  <Input
                    id="incidentTime"
                    type="time"
                    value={formData.incidentTime}
                    onChange={(e) => handleInputChange('incidentTime', e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Location */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Location</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="location">Location *</Label>
                  <Select 
                    value={formData.location} 
                    onValueChange={(value) => handleInputChange('location', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select location" />
                    </SelectTrigger>
                    <SelectContent>
                      {locations.map((location) => (
                        <SelectItem key={location} value={location}>
                          {location}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="exactLocation">Exact Location</Label>
                  <Input
                    id="exactLocation"
                    value={formData.exactLocation || ''}
                    onChange={(e) => handleInputChange('exactLocation', e.target.value)}
                    placeholder="Specific room, area, etc."
                  />
                </div>
              </div>
            </div>

            {/* People Involved */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">People Involved</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="reportedBy">Reported By *</Label>
                  <Select 
                    value={formData.reportedBy} 
                    onValueChange={(value) => handleInputChange('reportedBy', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select reporter" />
                    </SelectTrigger>
                    <SelectContent>
                      {personnel.map((person) => (
                        <SelectItem key={person} value={person}>
                          {person}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Involved Personnel</Label>
                <div className="flex gap-2">
                  <Input
                    value={personnelInput}
                    onChange={(e) => setPersonnelInput(e.target.value)}
                    placeholder="Add personnel"
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addPersonnel())}
                  />
                  <Button type="button" onClick={addPersonnel} variant="outline">Add</Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {formData.involvedPersonnel.map((person) => (
                    <div key={person} className="flex items-center gap-1 bg-secondary px-2 py-1 rounded">
                      <span className="text-sm">{person}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removePersonnel(person)}
                        className="h-4 w-4 p-0"
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Witnesses</Label>
                <div className="flex gap-2">
                  <Input
                    value={witnessInput}
                    onChange={(e) => setWitnessInput(e.target.value)}
                    placeholder="Add witness"
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addWitness())}
                  />
                  <Button type="button" onClick={addWitness} variant="outline">Add</Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {formData.witnesses.map((witness) => (
                    <div key={witness} className="flex items-center gap-1 bg-secondary px-2 py-1 rounded">
                      <span className="text-sm">{witness}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeWitness(witness)}
                        className="h-4 w-4 p-0"
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Incident Details */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Incident Details</h3>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="injuriesReported"
                    checked={formData.injuriesReported}
                    onCheckedChange={(checked) => handleInputChange('injuriesReported', checked)}
                  />
                  <Label htmlFor="injuriesReported">Injuries Reported</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="propertyDamage"
                    checked={formData.propertyDamage}
                    onCheckedChange={(checked) => handleInputChange('propertyDamage', checked)}
                  />
                  <Label htmlFor="propertyDamage">Property Damage</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="weaponsInvolved"
                    checked={formData.weaponsInvolved}
                    onCheckedChange={(checked) => handleInputChange('weaponsInvolved', checked)}
                  />
                  <Label htmlFor="weaponsInvolved">Weapons Involved</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="evidenceCollected"
                    checked={formData.evidenceCollected}
                    onCheckedChange={(checked) => handleInputChange('evidenceCollected', checked)}
                  />
                  <Label htmlFor="evidenceCollected">Evidence Collected</Label>
                </div>
              </div>

              {formData.weaponsInvolved && (
                <div className="space-y-2">
                  <Label>Weapon IDs</Label>
                  <div className="flex gap-2">
                    <Input
                      value={weaponInput}
                      onChange={(e) => setWeaponInput(e.target.value)}
                      placeholder="Add weapon ID"
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addWeapon())}
                    />
                    <Button type="button" onClick={addWeapon} variant="outline">Add</Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(formData.weaponIds || []).map((weaponId) => (
                      <div key={weaponId} className="flex items-center gap-1 bg-secondary px-2 py-1 rounded">
                        <span className="text-sm">{weaponId}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeWeapon(weaponId)}
                          className="h-4 w-4 p-0"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label>Equipment Involved</Label>
                <div className="flex gap-2">
                  <Input
                    value={equipmentInput}
                    onChange={(e) => setEquipmentInput(e.target.value)}
                    placeholder="Add equipment"
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addEquipment())}
                  />
                  <Button type="button" onClick={addEquipment} variant="outline">Add</Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(formData.equipmentInvolved || []).map((equipment) => (
                    <div key={equipment} className="flex items-center gap-1 bg-secondary px-2 py-1 rounded">
                      <span className="text-sm">{equipment}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeEquipment(equipment)}
                        className="h-4 w-4 p-0"
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Actions Taken */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Actions Taken</h3>
              
              <div className="space-y-2">
                <Label htmlFor="immediateActions">Immediate Actions</Label>
                <Textarea
                  id="immediateActions"
                  value={formData.immediateActions || ''}
                  onChange={(e) => handleInputChange('immediateActions', e.target.value)}
                  placeholder="Describe immediate actions taken"
                  rows={3}
                />
              </div>
            </div>

            {/* Reporting */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Reporting</h3>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="regulatoryReporting"
                  checked={formData.regulatoryReporting}
                  onCheckedChange={(checked) => handleInputChange('regulatoryReporting', checked)}
                />
                <Label htmlFor="regulatoryReporting">Requires Regulatory Reporting</Label>
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={handleCancel}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Saving...' : (editingIncident ? 'Update Incident' : 'Create Incident')}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    );
  }
);

IncidentFormModal.displayName = 'IncidentFormModal';

export { IncidentFormModal };

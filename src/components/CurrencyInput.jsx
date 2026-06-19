import React, { useState, useEffect } from 'react';

/**
 * Formats a raw number to ZAR currency format (e.g. 10000 -> R 10,000)
 * Allows decimal inputs.
 */
export function formatZarValue(val) {
  if (val === undefined || val === null || isNaN(val)) return '';
  if (val === 0) return '';

  const strVal = String(val);
  const parts = strVal.split('.');
  const integerPart = parts[0];
  const decimalPart = parts[1];

  // Add thousand commas to integer part
  const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  if (decimalPart !== undefined) {
    // Keep up to 2 decimal digits for ZAR cents
    return `R ${formattedInteger}.${decimalPart.slice(0, 2)}`;
  }
  return `R ${formattedInteger}`;
}

export default function CurrencyInput({
  value,
  onChange,
  className = 'form-input',
  placeholder = 'R 0.00',
  disabled = false,
  id
}) {
  const [displayValue, setDisplayValue] = useState('');

  // Keep in sync with parent numeric value
  useEffect(() => {
    if (value === 0 || value === '' || value === undefined) {
      setDisplayValue('');
    } else {
      const formatted = formatZarValue(value);
      // Only set if they are not editing decimals or type-ahead values that are currently partial (like ending in '.')
      const activeElement = document.activeElement;
      if (activeElement && activeElement.id === id && (displayValue.endsWith('.') || displayValue.endsWith('.0'))) {
        // Leave the user's typing state alone if it's currently focused and they are in the middle of typing decimals
        return;
      }
      setDisplayValue(formatted);
    }
  }, [value, id]);

  const handleChange = (e) => {
    let inputVal = e.target.value;

    // Handle empty state
    if (!inputVal || inputVal === 'R ' || inputVal === 'R') {
      setDisplayValue('');
      onChange(0);
      return;
    }

    // Strip characters that are not digits or decimal dot
    // But allow a single dot at the end for typing (e.g., "100.")
    let clean = inputVal.replace(/[^0-9.]/g, '');

    // Handle multiple dots by taking only the first one
    const parts = clean.split('.');
    if (parts.length > 2) {
      clean = parts[0] + '.' + parts.slice(1).join('');
    }

    // Update display value with "R " and thousands commas for the integer part
    const integerPart = parts[0];
    const decimalPart = parts[1];

    const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    
    let formattedText = `R ${formattedInteger}`;
    if (decimalPart !== undefined) {
      formattedText += `.${decimalPart.slice(0, 2)}`;
    } else if (clean.endsWith('.')) {
      formattedText += '.';
    }

    setDisplayValue(formattedText);

    // Propagate numeric value
    const numeric = parseFloat(clean);
    if (!isNaN(numeric)) {
      onChange(numeric);
    } else {
      onChange(0);
    }
  };

  const handleBlur = () => {
    // On blur, format to standard two decimal places if number is non-zero
    if (value && value !== 0) {
      setDisplayValue(value.toLocaleString('en-US', { style: 'currency', currency: 'ZAR' }).replace('ZAR', 'R').trim());
    }
  };

  return (
    <input
      type="text"
      id={id}
      value={displayValue}
      onChange={handleChange}
      onBlur={handleBlur}
      className={className}
      placeholder={placeholder}
      disabled={disabled}
    />
  );
}

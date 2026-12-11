"use client"

import type React from "react"
import { useState } from "react"
import styled from "styled-components"

interface AnimatedInputProps {
  label: string
  type?: "text" | "password" | "email"
  value?: string
  /** Receives the raw change EVENT (react-hook-form's register relies on it). */
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void
  placeholder?: string
  icon?: React.ReactNode
  onIconClick?: () => void
  name?: string
}

/** Everything else an <input> takes (incl. the ref register() supplies). */
type AnimatedInputAllProps = AnimatedInputProps &
  Omit<React.ComponentProps<"input">, keyof AnimatedInputProps | "type">


const FieldGroup = styled.div`
  display: flex;
  flex-direction: column;
  position: relative;
  margin-bottom: 2rem;
`

const InputContainer = styled.div`
  position: relative;
  display: flex;
  align-items: center;
`

const Label = styled.label<{ $isFocused: boolean; $hasValue: boolean }>`
  color: rgba(255, 255, 255, 0.6);
  font-size: ${(props) => (props.$isFocused || props.$hasValue ? "0.75rem" : "1rem")};
  text-transform: ${(props) => (props.$isFocused || props.$hasValue ? "uppercase" : "none")};
  letter-spacing: ${(props) => (props.$isFocused || props.$hasValue ? "0.05em" : "0")};
  font-weight: ${(props) => (props.$isFocused || props.$hasValue ? "500" : "400")};
  position: absolute;
  top: ${(props) => (props.$isFocused || props.$hasValue ? "-1.5rem" : "0.75rem")};
  left: 0;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  pointer-events: none;
  z-index: 1;
`

const Input = styled.input<{ $hasIcon: boolean }>`
  width: 100%;
  background: transparent;
  border: none;
  color: white;
  font-size: 1rem;
  padding: 0.75rem 0;
  padding-right: ${(props) => (props.$hasIcon ? "3rem" : "0")};
  border-bottom: 1px solid rgba(255, 255, 255, 0.2);
  outline: none;
  transition: border-color 0.2s ease;

  &:focus {
    border-bottom-color: rgba(255, 255, 255, 0.5);
  }

  &[type="password"] {
    letter-spacing: 0.2em;
    font-family: monospace;
  }

  /* Browser autofill — Chrome paints an opaque light background and forces the
     text dark, which washes out the white text AND the toggle icon sitting over
     it. Keep the field transparent on the glass panel (the 100000s transition
     defers Chrome's autofill background so it never actually paints) and pin the
     text/caret white so everything stays visible. */
  &:-webkit-autofill,
  &:-webkit-autofill:hover,
  &:-webkit-autofill:focus,
  &:-webkit-autofill:active {
    -webkit-text-fill-color: #ffffff;
    caret-color: #ffffff;
    transition: background-color 100000s ease-in-out 0s;
  }
`

const IconButton = styled.button`
  position: absolute;
  right: 0;
  background: rgba(255, 255, 255, 0.1);
  border: none;
  color: rgba(255, 255, 255, 0.6);
  width: 32px;
  height: 32px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.2);
    color: rgba(255, 255, 255, 0.8);
  }
`

export default function AnimatedInput({
  label,
  type = "text",
  value,
  onChange,
  onBlur,
  placeholder,
  icon,
  onIconClick,
  name,
  ...rest
}: AnimatedInputAllProps) {
  const [isFocused, setIsFocused] = useState(false)
  const [hasContent, setHasContent] = useState(false)

  const handleFocus = () => setIsFocused(true)

  // Compose rather than replace: react-hook-form's register() supplies its own
  // onBlur (it drives touched/validation) and we must not swallow it.
  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(false)
    onBlur?.(e)
  }

  /**
   * Pass the EVENT through, not e.target.value.
   *
   * These inputs are wired with {...form.register(name)}, and react-hook-form's
   * onChange reads `e.target.name`. Handing it a bare string threw
   * "Cannot read properties of undefined (reading 'name')" on every keystroke
   * (RHF still captured values via its ref, so it failed silently).
   */
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setHasContent(e.target.value.length > 0)
    onChange?.(e)
  }

  // With register() the input is uncontrolled, so `value` is undefined — track
  // content locally so the floating label still lifts.
  const hasValue =
    value !== undefined && value !== null ? String(value).length > 0 : hasContent

  return (
    <FieldGroup>
      <InputContainer>
        <Label $isFocused={isFocused} $hasValue={hasValue}>
          {label}
        </Label>
        <Input
          type={type}
          {...(value !== undefined ? { value } : {})}
          placeholder={placeholder}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          $hasIcon={!!icon}
          name={name}
          {...rest}
        />
        {icon && (
          <IconButton type="button" onClick={onIconClick}>
            {icon}
          </IconButton>
        )}
      </InputContainer>
    </FieldGroup>
  )
}

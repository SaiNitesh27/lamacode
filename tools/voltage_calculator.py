import sys

def calculate_voltage():
    try:
        current = float(input("Enter current (A): "))
        resistance = float(input("Enter resistance (Ω): "))
        voltage = current * resistance
        print(f"Voltage: {voltage:.2f} V")
    except ValueError:
        print("Invalid input. Please enter a valid number.")

def calculate_current():
    try:
        voltage = float(input("Enter voltage (V): "))
        resistance = float(input("Enter resistance (Ω): "))
        if resistance == 0:
            print("Resistance cannot be zero when calculating current.")
            return
        current = voltage / resistance
        print(f"Current: {current:.2f} A")
    except ValueError:
        print("Invalid input. Please enter a valid number.")

def calculate_resistance():
    try:
        voltage = float(input("Enter voltage (V): "))
        current = float(input("Enter current (A): "))
        if current == 0:
            print("Current cannot be zero when calculating resistance.")
            return
        resistance = voltage / current
        print(f"Resistance: {resistance:.2f} Ω")
    except ValueError:
        print("Invalid input. Please enter a valid number.")

def main():
    while True:
        print("\nOhm's Law Calculator")
        print("1. Voltage (I*R)")
        print("2. Current (V/R)")
        print("3. Resistance (V/I)")
        print("4. Exit")
        choice = input("Enter your choice: ")

        if choice == '1':
            calculate_voltage()
        elif choice == '2':
            calculate_current()
        elif choice == '3':
            calculate_resistance()
        elif choice == '4':
            print("Exiting the calculator.")
            sys.exit(0)
        else:
            print("Invalid choice. Please try again.")

if __name__ == "__main__":
    main()

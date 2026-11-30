## ADDED Requirements

### Requirement: Private functions reach the internet through one NAT instance

The API and migrate functions SHALL reach the internet through a single NAT instance with 1 GB of memory. The instance SHALL accept traffic only from inside the VPC. It SHALL be created after its subnet's internet route and deleted before that route and the internet gateway attachment.

#### Scenario: Instance size

- **WHEN** the synthesized stack is inspected
- **THEN** it has exactly one NAT instance, of type `t4g.micro`, and no NAT gateway

#### Scenario: No traffic from the internet

- **WHEN** the synthesized stack is inspected
- **THEN** the only inbound rule of the NAT instance's security group is the VPC's own address range

#### Scenario: Creation and deletion order

- **WHEN** the synthesized stack is inspected
- **THEN** the NAT instance depends on its subnet's default route, and that route depends on the internet gateway attachment
